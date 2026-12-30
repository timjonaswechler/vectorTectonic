use std::{
    error::Error,
    fs::File,
    io::{Read, Write},
    path::Path,
};

use tectonic_core::{initial_world::InitialWorld, snapshot::MAX_BYTES};

pub(super) fn read(path: &Path) -> Result<InitialWorld, Box<dyn Error>> {
    let mut bytes = Vec::new();
    File::open(path)?
        .take(MAX_BYTES as u64 + 1)
        .read_to_end(&mut bytes)?;
    Ok(InitialWorld::resume(&bytes)?)
}

pub(super) fn write(path: &Path, world: &InitialWorld) -> Result<(), Box<dyn Error>> {
    let bytes = world.snapshot()?;
    let directory = path
        .parent()
        .filter(|directory| !directory.as_os_str().is_empty())
        .unwrap_or_else(|| Path::new("."));
    let mut temporary = tempfile::NamedTempFile::new_in(directory)?;
    temporary.write_all(&bytes)?;
    temporary.as_file().sync_all()?;
    temporary.persist(path)?;
    Ok(())
}
