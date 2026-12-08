export const PAGE_SIZE_OPTIONS = Object.freeze([10, 25, 50, 100])

export function getPagination(total, page = 1, pageSize = 10) {
  if (!Number.isSafeInteger(total) || total < 0 || !Number.isSafeInteger(page) || !Number.isSafeInteger(pageSize) || pageSize <= 0) {
    throw new RangeError('Paginação inválida')
  }
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(Math.max(1, page), pageCount)
  const offset = (current - 1) * pageSize
  return { page: current, pageCount, first: total ? offset + 1 : 0, last: Math.min(offset + pageSize, total) }
}

export function paginateRows(rows, page = 1, pageSize = 10) {
  const info = getPagination(rows.length, page, pageSize)
  return { rows: rows.slice((info.page - 1) * pageSize, info.last), ...info }
}
