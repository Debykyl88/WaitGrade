import {describe, expect, it, vi} from 'vitest';
import type {StationDestinationRow} from '../src/core/types.js';
import {pickStationSummaryGrades} from '../src/data/edge.js';
import {buildSampleStationFixture} from './lazy-wasm-fixtures.js';

vi.mock('cloudflare:workers', () => ({env: {}}));
vi.mock('../src/data/edge-wasm-loader.js', () => ({}));

describe('pickStationSummaryGrades', () => {
  const station = buildSampleStationFixture('hub');
  const [weekday] = station.destinations;
  const local: StationDestinationRow = {
    ...weekday,
    wdGrade: '—',
    wdHEff: null,
    wdCount: 0,
    isPartWeek: true,
  };
  const express: StationDestinationRow = {
    ...local,
    operator: 'Weekend Express',
    operatorSlug: 'express',
    weGrade: 'A',
    weHEff: 6,
    weCount: 120,
  };
  const inactive: StationDestinationRow = {
    ...local,
    destSlug: 'closed',
    destName: 'Closed',
    weGrade: '—',
    weHEff: null,
    weCount: 0,
  };

  it('skips inactive rows and picks the best weekend grade and operator', () => {
    const hub = {...station, destinations: [inactive, local, express]};
    expect(pickStationSummaryGrades(hub, null)).toEqual({
      wd: '—',
      we: 'A',
      operatorLabel: 'Weekend Express',
    });
  });

  it('uses the station name and dashes when all rows are inactive', () => {
    const hub = {...station, destinations: [inactive]};
    expect(pickStationSummaryGrades(hub, undefined)).toEqual({
      wd: '—',
      we: '—',
      operatorLabel: station.name,
    });
  });

  it('prefers weekday service unless the filter excludes it', () => {
    const hub = {...station, destinations: [express, weekday]};
    expect(pickStationSummaryGrades(hub, 'all')).toEqual({
      wd: weekday.wdGrade,
      we: weekday.weGrade,
      operatorLabel: weekday.operator,
    });
    expect(pickStationSummaryGrades(hub, ' EXPRESS ')).toEqual({
      wd: '—',
      we: 'A',
      operatorLabel: 'Weekend Express',
    });
  });
});
