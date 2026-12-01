import { describe, it, expect } from 'vitest';
import { selectCalculatorTool } from '@/lib/router/fallback';
import { extractToolArguments } from '@/lib/server/extractToolArguments';

function route(query: string) {
  const tool = selectCalculatorTool(query);
  return { tool, args: extractToolArguments(query, tool, 'calculator') };
}

describe('Calculator fallback regressions (review items 4 & 5)', () => {
  it('treats a leading negative number as a sign, not subtraction', () => {
    expect(route('add -2 and 3')).toEqual({ tool: 'add', args: { a: -2, b: 3 } });
  });

  it('keeps negative signs on numbers after the first', () => {
    expect(route('add 3 and -2')).toEqual({ tool: 'add', args: { a: 3, b: -2 } });
    expect(route('multiply -4 by -5')).toEqual({ tool: 'multiply', args: { a: -4, b: -5 } });
    expect(route('5 - -3')).toEqual({ tool: 'subtract', args: { a: 5, b: -3 } });
  });

  it('still reads binary minus as subtraction', () => {
    expect(route('10-4')).toEqual({ tool: 'subtract', args: { a: 10, b: 4 } });
    expect(route('10 -4')).toEqual({ tool: 'subtract', args: { a: 10, b: 4 } });
    expect(route('-5 - 3')).toEqual({ tool: 'subtract', args: { a: -5, b: 3 } });
    expect(route('subtract 3 from 10')).toEqual({ tool: 'subtract', args: { a: 10, b: 3 } });
  });

  it('routes negative-temperature conversions to convert_units', () => {
    expect(route('convert -40 C to F')).toEqual({
      tool: 'convert_units',
      args: { value: -40, from: 'C', to: 'F' },
    });
  });

  it('does not treat a slash inside a unit as division', () => {
    expect(selectCalculatorTool('convert 100 km/h')).toBe('convert_units');
    expect(selectCalculatorTool('12 / 4')).toBe('divide');
  });

  it('recognizes standalone meters as a unit', () => {
    expect(route('convert 10 ft to m')).toEqual({
      tool: 'convert_units',
      args: { value: 10, from: 'ft', to: 'm' },
    });
    expect(route('convert 3m to feet').args).toEqual({ value: 3, from: 'm', to: 'ft' });
  });

  it('does not match units inside other words', () => {
    expect(extractToolArguments('convert 5 kg to lb on the left', 'convert_units', 'calculator')).toEqual({
      value: 5,
      from: 'kg',
      to: 'lb',
    });
  });

  it('keeps Chinese operators and units working', () => {
    expect(selectCalculatorTool('5 减 3')).toBe('subtract');
    expect(route('100米等于多少英尺')).toEqual({
      tool: 'convert_units',
      args: { value: 100, from: 'm', to: 'ft' },
    });
  });
});
