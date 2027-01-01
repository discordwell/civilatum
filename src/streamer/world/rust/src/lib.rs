//! The finished game's hard number work. What it gets and gives are plain arrays in its own memory; it knows nothing of the page, of pictures or of time, and the
//! same numbers in are the same numbers out on every machine. Who calls what: `../index.ts`.

use std::alloc::{Layout, alloc, dealloc};

/// Sixteen, so that four numbers at once (simd128) may begin anywhere in it.
fn room(bytes: usize) -> Layout {
    Layout::from_size_align(bytes.max(16), 16).expect("as much as there is room for")
}

/// Room for so many bytes, for what is brought here. What lies in it is anything, until it is written.
#[unsafe(no_mangle)]
pub extern "C" fn take(bytes: usize) -> *mut u8 {
    // SAFETY: never for nothing: `room` asks for sixteen bytes at least.
    unsafe { alloc(room(bytes)) }
}

/// And back again.
///
/// # Safety
/// `at` came from `take` with the same number of bytes, and nobody reads it any more.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn give(at: *mut u8, bytes: usize) {
    unsafe { dealloc(at, room(bytes)) }
}
