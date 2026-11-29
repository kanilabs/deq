//! Where output files go: `--out` handling, overwrite checks and writing.

use crate::CliError;
use crate::parse::Flags;
use serde_json::Value;
use std::path::{MAIN_SEPARATOR, Path, PathBuf};

/// A file to write: the path shown in messages, the real path and the bytes.
pub struct File {
    display: String,
    path: PathBuf,
    data: Vec<u8>,
}

impl File {
    /// A file at `display`, relative to the working directory unless absolute.
    pub fn new(display: String, data: Vec<u8>) -> Self {
        let path = std::path::absolute(&display).unwrap_or_else(|_| PathBuf::from(&display));
        Self {
            display,
            path,
            data,
        }
    }
}

fn ends_with_sep(s: &str) -> bool {
    s.ends_with('/') || s.ends_with('\\')
}

/// Join with the platform separator unless `dir` already ends with one.
pub fn join_path(dir: &str, names: &[&str]) -> String {
    let mut out = dir.to_owned();
    for name in names {
        if !ends_with_sep(&out) {
            out.push(MAIN_SEPARATOR);
        }
        out.push_str(name);
    }
    out
}

/// The errno name of an I/O error, as Python and Node report it.
pub fn errno(e: &std::io::Error) -> &'static str {
    use std::io::ErrorKind as K;
    match e.kind() {
        K::NotFound => "ENOENT",
        K::PermissionDenied => "EACCES",
        K::NotADirectory => "ENOTDIR",
        K::IsADirectory => "EISDIR",
        K::AlreadyExists => "EEXIST",
        K::ReadOnlyFilesystem => "EROFS",
        K::StorageFull => "ENOSPC",
        _ => "error",
    }
}

/// Check every target first (nothing is written if one fails), then write them all.
///
/// # Errors
/// [`CliError::Io`] when a target exists without `force`, is not a regular file, or cannot be
/// written.
pub fn write_all(targets: &[File], force: bool) -> Result<(), CliError> {
    for t in targets {
        let Ok(meta) = std::fs::symlink_metadata(&t.path) else {
            continue;
        };
        if !force {
            return Err(CliError::Io(format!(
                "{} exists; use --force to overwrite",
                t.display
            )));
        }
        if !meta.file_type().is_file() {
            return Err(CliError::Io(format!("{} is not a regular file", t.display)));
        }
    }
    for t in targets {
        t.path
            .parent()
            .map_or(Ok(()), std::fs::create_dir_all)
            .and_then(|()| write_file(&t.path, &t.data, force))
            .map_err(|e| CliError::Io(format!("cannot write {}: {}", t.display, errno(&e))))?;
    }
    Ok(())
}

/// Create `path` exclusively (never through an existing file or link) and write `data`.
fn write_new(path: &std::path::Path, data: &[u8]) -> std::io::Result<()> {
    use std::io::Write as _;
    std::fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(path)?
        .write_all(data)
}

/// Write one target: exclusively, or with `force` through a temporary file and a rename, so
/// a link created after the checks in [`write_all`] is never followed.
fn write_file(path: &std::path::Path, data: &[u8], force: bool) -> std::io::Result<()> {
    static COUNTER: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
    if !force {
        return write_new(path, data);
    }
    let n = COUNTER.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| d.subsec_nanos());
    let mut tmp = path.as_os_str().to_owned();
    tmp.push(format!(".{}-{nanos:x}-{n}.tmp", std::process::id()));
    let tmp = std::path::PathBuf::from(tmp);
    let result = write_new(&tmp, data).and_then(|()| std::fs::rename(&tmp, path));
    if result.is_err() {
        let _ = std::fs::remove_file(&tmp);
    }
    result
}

/// Write command output: to stdout for `--out -`, else to files (see [`write_all`]).
///
/// `--out` names the file when there is one, else a directory (also when it ends with a
/// separator or is an existing directory).
///
/// # Errors
/// [`CliError::Usage`] when `--out -` gets more than one file, and the errors of [`write_all`].
pub fn emit(command: &str, files: Vec<(String, Vec<u8>)>, flags: &Flags) -> Result<(), CliError> {
    let force = flags.get("force") == Some(&Value::Bool(true));
    let targets: Vec<File> = match flags.get("out").and_then(Value::as_str) {
        Some("-") => {
            let count = files.len();
            let mut files = files.into_iter();
            return match (files.next(), count) {
                (Some((_, data)), 1) => {
                    crate::stdout(&data);
                    Ok(())
                }
                _ => Err(CliError::Usage(
                    format!("--out - writes one file, but this makes {count}"),
                    Some(command.to_owned()),
                )),
            };
        }
        None => files.into_iter().map(|(n, d)| File::new(n, d)).collect(),
        Some(out) => {
            let is_dir = std::fs::symlink_metadata(Path::new(out)).is_ok_and(|m| m.is_dir());
            if files.len() == 1 && !ends_with_sep(out) && !is_dir {
                files
                    .into_iter()
                    .map(|(_, d)| File::new(out.to_owned(), d))
                    .collect()
            } else {
                files
                    .into_iter()
                    .map(|(n, d)| File::new(join_path(out, &[&n]), d))
                    .collect()
            }
        }
    };
    write_all(&targets, force)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn joins_once_per_separator() {
        let sep = MAIN_SEPARATOR;
        assert_eq!(join_path("out", &["a", "b"]), format!("out{sep}a{sep}b"));
        assert_eq!(join_path("out/", &["a"]), "out/a");
        assert_eq!(join_path("out\\", &["a"]), "out\\a");
    }

    #[test]
    fn names_io_errors() {
        assert_eq!(
            errno(&std::io::Error::from(std::io::ErrorKind::NotFound)),
            "ENOENT"
        );
        assert_eq!(errno(&std::io::Error::other("x")), "error");
    }
}
