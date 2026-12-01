import { ReportsService } from './reports.service.js';

describe('ReportsService', () => {
  it('returns both terminal-state counters using UTC day boundaries', async () => {
    const queryRaw = vi.fn().mockResolvedValue([{ status: 'COMPLETADA', total: 3 }]);
    const service = new ReportsService({ $queryRaw: queryRaw } as never);

    await expect(service.dailyCutoff('2026-12-01')).resolves.toEqual({
      date: '2026-12-01', counts: { COMPLETADA: 3, CANCELADA: 0 },
    });
    expect(queryRaw.mock.calls[0][1]).toEqual(new Date('2026-12-01T00:00:00.000Z'));
    expect(queryRaw.mock.calls[0][2]).toEqual(new Date('2026-12-02T00:00:00.000Z'));
  });

  it('keeps report-by-specialty aggregation in SQL and orders by count descending', async () => {
    const queryRaw = vi.fn().mockResolvedValue([]);
    const service = new ReportsService({ $queryRaw: queryRaw } as never);

    await service.appointmentsBySpecialty();

    const sql = queryRaw.mock.calls[0][0].join('');
    expect(sql).toContain('INNER JOIN "Appointment"');
    expect(sql).toContain('ORDER BY COUNT(a."id") DESC');
  });
});
