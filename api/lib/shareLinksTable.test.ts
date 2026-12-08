import { beforeEach, describe, expect, it, vi } from 'vitest'

const tableClient = vi.hoisted(() => ({
  getEntity: vi.fn(),
  updateEntity: vi.fn(),
}))

vi.mock('@azure/data-tables', () => ({
  TableClient: { fromConnectionString: vi.fn(() => tableClient) },
}))

process.env.AZURE_STORAGE_CONNECTION_STRING = 'UseDevelopmentStorage=true'

import { markShareLinkViewed } from './shareLinksTable'

function httpError(statusCode: number) {
  return Object.assign(new Error(`HTTP ${statusCode}`), { statusCode })
}

beforeEach(() => {
  tableClient.getEntity.mockReset()
  tableClient.updateEntity.mockReset()
})

describe('markShareLinkViewed', () => {
  it('increments the count with a conditional (ETag) merge', async () => {
    tableClient.getEntity.mockResolvedValueOnce({ viewCount: 4, etag: 'W/"1"' })
    tableClient.updateEntity.mockResolvedValueOnce({})
    await markShareLinkViewed('abc')
    expect(tableClient.updateEntity).toHaveBeenCalledTimes(1)
    const [entity, mode, options] = tableClient.updateEntity.mock.calls[0]
    expect(entity).toMatchObject({ rowKey: 'abc', viewCount: 5 })
    expect(typeof entity.lastViewedAtEpoch).toBe('number')
    expect(mode).toBe('Merge')
    expect(options).toEqual({ etag: 'W/"1"' })
  })

  it('re-reads and retries when another update won the race', async () => {
    tableClient.getEntity
      .mockResolvedValueOnce({ viewCount: 4, etag: 'W/"1"' })
      .mockResolvedValueOnce({ viewCount: 5, etag: 'W/"2"' })
    tableClient.updateEntity.mockRejectedValueOnce(httpError(412)).mockResolvedValueOnce({})
    await markShareLinkViewed('abc')
    expect(tableClient.updateEntity).toHaveBeenCalledTimes(2)
    const [entity, , options] = tableClient.updateEntity.mock.calls[1]
    expect(entity.viewCount).toBe(6)
    expect(options).toEqual({ etag: 'W/"2"' })
  })

  it('gives up after repeated conflicts', async () => {
    tableClient.getEntity.mockResolvedValue({ viewCount: 1, etag: 'W/"x"' })
    tableClient.updateEntity.mockRejectedValue(httpError(412))
    await expect(markShareLinkViewed('abc')).rejects.toMatchObject({ statusCode: 412 })
    expect(tableClient.updateEntity).toHaveBeenCalledTimes(3)
  })

  it('does nothing when the link no longer exists', async () => {
    tableClient.getEntity.mockRejectedValueOnce(httpError(404))
    await markShareLinkViewed('abc')
    expect(tableClient.updateEntity).not.toHaveBeenCalled()
  })

  it('starts counting from zero when no count is stored', async () => {
    tableClient.getEntity.mockResolvedValueOnce({ etag: 'W/"1"' })
    tableClient.updateEntity.mockResolvedValueOnce({})
    await markShareLinkViewed('abc')
    expect(tableClient.updateEntity.mock.calls[0][0].viewCount).toBe(1)
  })
})
