import {describe, it, expect} from 'vitest';
import {addDays} from './date.js';

describe('addDays', () => {
	it.each([
		{days: 20, expected: '2024-07-05T12:00:00.000Z'},
		{days: 0, expected: '2024-06-15T12:00:00.000Z'},
		{days: -15, expected: '2024-05-31T12:00:00.000Z'},
	])('adds $days days', ({days, expected}) => {
		expect(addDays(new Date('2024-06-15T12:00:00.000Z'), days)).toEqual(new Date(expected));
	});

	it('does not change the given date', () => {
		const date = new Date('2024-06-15T12:00:00.000Z');

		addDays(date, 1);

		expect(date).toEqual(new Date('2024-06-15T12:00:00.000Z'));
	});
});
