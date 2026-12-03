export function readInteger(view: DataView, width: number, offset: number, littleEndian: boolean) {
  if (width === 1) return view.getInt8(offset)
  if (width === 2) return view.getInt16(offset,littleEndian)
  return view.getInt32(offset,littleEndian)
}

export function writeIntegers(values: number[], width: number, littleEndian: boolean) {
  const view = new DataView(new ArrayBuffer(values.length * width))
  values.forEach((value,index) => {
    const offset = index * width
    if (width === 1) view.setInt8(offset,value)
    else if (width === 2) view.setInt16(offset,value,littleEndian)
    else view.setInt32(offset,value,littleEndian)
  })
  return view
}
