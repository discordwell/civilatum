// How a film or a photograph gets out of the browser: into the phone's own sheet, onto the disk, or onto the clipboard. Nothing goes anywhere without a tap.

export function download(blob: Blob, name: string): void {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
}

const can = (what: ShareData): boolean => { try { return !!navigator.canShare?.(what) } catch { return false } }
/** Whether this machine is held in a hand and hands on files of this kind by a sheet of its own. */
export const sends = (type: string): boolean => matchMedia('(pointer: coarse)').matches && can({ files: [new File(['.'], `a.${type.split('/')[1]}`, { type })] })

/** One line and the file. `fresh`: he has pressed just now. A browser lets nobody share who has pressed too long ago, and then `late` comes back: it is there, and he presses once more. One that says no all the
 * same never lets anybody: then it is saved. */
export async function share(file: File, text: string, fresh = true): Promise<'sent' | 'shut' | 'late' | 'saved'> {
  const all = { files: [file], text }
  try {
    await navigator.share(can(all) ? all : { files: [file] })
    return 'sent'
  } catch (e) {
    const { name } = e as Error
    // He has shut the sheet, or it stands open already.
    if (name === 'AbortError' || name === 'InvalidStateError') return 'shut'
    if (!fresh && name === 'NotAllowedError') return 'late'
    download(file, file.name)
    return 'saved'
  }
}

/** A picture to be pasted: a browser that knows how takes one that is still being made. */
export const copies = (): boolean => typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write
export const copy = (png: Promise<Blob>): Promise<void> => navigator.clipboard.write([new ClipboardItem({ 'image/png': png })])
