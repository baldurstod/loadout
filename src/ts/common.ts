export enum CameraType {
	FirstPerson = 'FirstPerson',
	Orbit = 'orbit',
	FreeFly = 'freefly',
}

export type SortDirection = 'ascending' | 'descending';
export type SortField = 'name' | 'index' | 'slot' | 'subscriptions' | 'updated' | 'created' | 'random';

export function getSortDirectionAsNumber(direction: SortDirection): number {
	return direction === 'ascending' ? 1 : -1;
}
