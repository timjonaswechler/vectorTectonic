//! Versioned storage for dated geological records.

use std::{error::Error, fmt};

use serde::{Deserialize, Deserializer, Serialize, de::DeserializeOwned};

use crate::geometry::GeometryError;
use crate::initial_world::InvalidStart;

/// Maximum envelope size accepted by the prototype.
pub const MAX_BYTES: usize = 1024 * 1024;
const MAGIC: &str = "vectorTectonic";
const VERSION: &str = "2";

#[derive(Debug)]
pub enum SnapshotError {
    Header,
    IncompatibleVersion(String),
    IncompatibleModel,
    TooLarge,
    Integrity,
    Records(serde_json::Error),
    Geometry(GeometryError),
    InvalidStart(InvalidStart),
    InvalidRecord(&'static str),
}

impl fmt::Display for SnapshotError {
    fn fmt(&self, out: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Header => write!(out, "missing or invalid snapshot header"),
            Self::IncompatibleVersion(version) => {
                write!(out, "unsupported snapshot version {version}")
            }
            Self::IncompatibleModel => write!(out, "incompatible snapshot model, frame or units"),
            Self::TooLarge => write!(out, "snapshot exceeds {MAX_BYTES} bytes"),
            Self::Integrity => write!(
                out,
                "snapshot checksum mismatch (damaged or incomplete file)"
            ),
            Self::Records(reason) => write!(out, "invalid snapshot records: {reason}"),
            Self::Geometry(reason) => write!(out, "invalid snapshot geometry: {reason:?}"),
            Self::InvalidStart(reason) => write!(out, "invalid starting world: {reason:?}"),
            Self::InvalidRecord(record) => write!(out, "invalid snapshot record: {record}"),
        }
    }
}

impl Error for SnapshotError {}

// The schema distinguishes an explicit null value from a missing record field.
pub(crate) fn present_option<'de, D, T>(input: D) -> Result<Option<T>, D::Error>
where
    D: Deserializer<'de>,
    T: Deserialize<'de>,
{
    Option::deserialize(input)
}

pub(crate) fn encode<T: Serialize>(kind: &str, records: &T) -> Result<Vec<u8>, SnapshotError> {
    let payload = serde_json::to_vec(records).map_err(SnapshotError::Records)?;
    let checksum = crc32fast::hash(&payload);
    let mut bytes = format!("{MAGIC} {VERSION} {kind} {checksum:08x}\n").into_bytes();
    if bytes.len() + payload.len() > MAX_BYTES {
        return Err(SnapshotError::TooLarge);
    }
    bytes.extend(payload);
    Ok(bytes)
}

pub(crate) fn decode<T: DeserializeOwned>(kind: &str, bytes: &[u8]) -> Result<T, SnapshotError> {
    if bytes.len() > MAX_BYTES {
        return Err(SnapshotError::TooLarge);
    }
    let newline = bytes
        .iter()
        .position(|&byte| byte == b'\n')
        .ok_or(SnapshotError::Header)?;
    let (header, payload) = (&bytes[..newline], &bytes[newline + 1..]);
    let header = std::str::from_utf8(header).map_err(|_| SnapshotError::Header)?;
    let mut fields = header.split(' ');
    let (Some(MAGIC), Some(version), Some(model), Some(checksum), None) = (
        fields.next(),
        fields.next(),
        fields.next(),
        fields.next(),
        fields.next(),
    ) else {
        return Err(SnapshotError::Header);
    };
    if version != VERSION {
        return Err(SnapshotError::IncompatibleVersion(version.into()));
    }
    if model != kind {
        return Err(SnapshotError::IncompatibleModel);
    }
    let expected = u32::from_str_radix(checksum, 16).map_err(|_| SnapshotError::Header)?;
    if crc32fast::hash(payload) != expected {
        return Err(SnapshotError::Integrity);
    }
    serde_json::from_slice(payload).map_err(SnapshotError::Records)
}
