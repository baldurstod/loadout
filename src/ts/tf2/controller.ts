import { SortDirection, SortField } from '../common';
import { Ragdoll, Tf2Character } from './characters/character';
import { UsePlayerModels } from './enums';
import { Tf2Item } from './items/item';
import { Tf2ItemTemplate } from './items/itemtemplate';

export type Tf2LoadoutControllerEvent =
	'itemadded'
	| 'itemremoved'
	| 'inititems'
	| 'itemsloaded'
	| 'sfmitemsloaded'
	| 'systemsloaded'
	| 'setitemfilter'
	| 'setitemsortdirection'
	| 'filtersupdated'
	| 'setitemsortfield'
	| 'itempinned'
	| 'setinvulnerable'
	| 'setragdoll'
	| 'setanim'
	| 'setapplytoall'
	| 'usebots'
	| 'importpresets'
	| 'changeanimframe'
	| 'characterchanged'
	| 'activatemeettheteammap'
	| 'presetsupdated'
	;

// Same as CustomEventInit with required detail
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface Tf2LoadoutControllerEventInit<T = any> extends EventInit {
	detail: T;
}

export class Tf2LoadoutController {
	static readonly #eventTarget = new EventTarget();

	static addEventListener(type: 'itemadded', callback: (evt: CustomEvent<Tf2Item>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'itemremoved', callback: (evt: CustomEvent<Tf2Item>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'itemsloaded', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'inititems', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'sfmitemsloaded', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'systemsloaded', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'setitemfilter', callback: (evt: CustomEvent<SetItemFilter>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'setitemsortdirection', callback: (evt: CustomEvent<Tf2ItemSortDirection>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'filtersupdated', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'setitemsortfield', callback: (evt: CustomEvent<Tf2ItemSortField>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'itempinned', callback: (evt: CustomEvent<ItemPinned>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'setinvulnerable', callback: (evt: CustomEvent<boolean>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'setragdoll', callback: (evt: CustomEvent<Ragdoll>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'setanim', callback: (evt: CustomEvent<string>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'setapplytoall', callback: (evt: CustomEvent<boolean>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'usebots', callback: (evt: CustomEvent<UsePlayerModels>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'importpresets', callback: (evt: CustomEvent<File[]>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'changeanimframe', callback: (evt: CustomEvent<number>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'characterchanged', callback: (evt: CustomEvent<Tf2Character>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'activatemeettheteammap', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'presetsupdated', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: Tf2LoadoutControllerEvent, callback: (evt: CustomEvent) => void, options?: AddEventListenerOptions | boolean): void {
		this.#eventTarget.addEventListener(type, callback as (evt: Event) => void, options);
	}

	static dispatchEvent(type: 'itemadded', options: Tf2LoadoutControllerEventInit<Tf2Item>): boolean;
	static dispatchEvent(type: 'itemremoved', options: Tf2LoadoutControllerEventInit<Tf2Item>): boolean;
	static dispatchEvent(type: 'itemsloaded', options?: CustomEventInit<void>): boolean;
	static dispatchEvent(type: 'inititems', options?: CustomEventInit<void>): boolean;
	static dispatchEvent(type: 'sfmitemsloaded', options?: CustomEventInit<void>): boolean;
	static dispatchEvent(type: 'systemsloaded', options?: CustomEventInit<void>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.Id, value: number | undefined, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.Name, value: string, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.Selected, value: boolean, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.Workshop, value: boolean, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.SfmWorkshop, value: boolean, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.SfmUniverse, value: string, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.SfmModel, value: string, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.HideConflict, value: boolean | undefined, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.TournamentMedals, value: boolean, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.ShowMultiClass, value: boolean, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.ShowOneClass, value: boolean, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.ShowAllClass, value: boolean, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.DoNotFilterPerClass, value: boolean, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.Paintable, value: boolean | undefined, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.Warpaintable, value: boolean | undefined, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.Halloween, value: boolean | undefined, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.DisplayMedals, value: boolean, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.DisplayWeapons, value: boolean, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.DisplayCosmetics, value: boolean, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.DisplayTaunts, value: boolean, }>): boolean;
	static dispatchEvent(type: 'setitemfilter', options: Tf2LoadoutControllerEventInit<{ attribute: ItemFilterAttribute.Collection, value: string, }>): boolean;
	static dispatchEvent(type: 'setitemsortdirection', options: Tf2LoadoutControllerEventInit<Tf2ItemSortDirection>): boolean;
	static dispatchEvent(type: 'filtersupdated', options?: CustomEventInit<void>): boolean;
	static dispatchEvent(type: 'setitemsortfield', options: Tf2LoadoutControllerEventInit<Tf2ItemSortField>): boolean;
	static dispatchEvent(type: 'itempinned', options: Tf2LoadoutControllerEventInit<ItemPinned>): boolean;
	static dispatchEvent(type: 'setinvulnerable', options: Tf2LoadoutControllerEventInit<boolean>): boolean;
	static dispatchEvent(type: 'setragdoll', options: Tf2LoadoutControllerEventInit<Ragdoll>): boolean;
	static dispatchEvent(type: 'setanim', options: Tf2LoadoutControllerEventInit<string>): boolean;
	static dispatchEvent(type: 'setapplytoall', options: Tf2LoadoutControllerEventInit<boolean>): boolean;
	static dispatchEvent(type: 'usebots', options: Tf2LoadoutControllerEventInit<UsePlayerModels>): boolean;
	static dispatchEvent(type: 'importpresets', options: Tf2LoadoutControllerEventInit<File[]>): boolean;
	static dispatchEvent(type: 'changeanimframe', options: Tf2LoadoutControllerEventInit<number>): boolean;
	static dispatchEvent(type: 'characterchanged', options: Tf2LoadoutControllerEventInit<Tf2Character>): boolean;
	static dispatchEvent(type: 'activatemeettheteammap', options?: CustomEventInit<void>): boolean;
	static dispatchEvent(type: 'presetsupdated', options?: CustomEventInit<void>): boolean;
	static dispatchEvent<T>(type: Tf2LoadoutControllerEvent, options?: CustomEventInit<T>): boolean {
		return this.#eventTarget.dispatchEvent(new CustomEvent<T>(type, options));
	}

	static removeEventListener(type: Tf2LoadoutControllerEvent, callback: EventListenerOrEventListenerObject | null, options?: EventListenerOptions | boolean): void {
		this.#eventTarget.removeEventListener(type, callback, options);
	}
}

export enum ItemFilterAttribute {//TODO: turn into type
	Id,
	Name,
	Selected,
	Workshop,
	SfmWorkshop,
	SfmUniverse,
	SfmModel,
	HideConflict,
	TournamentMedals,
	ShowMultiClass,
	ShowOneClass,
	ShowAllClass,
	DoNotFilterPerClass,
	Paintable,
	Warpaintable,
	Halloween,
	DisplayMedals,
	DisplayWeapons,
	DisplayCosmetics,
	DisplayTaunts,
	Collection,
}

export type SetItemFilter = {
	attribute: ItemFilterAttribute;
	value: string | boolean | undefined;
}

export type ItemPinned = {
	item: Tf2ItemTemplate;
	pinned: boolean;
}

export type Tf2ItemSource = 'tf2' | 'tf2workshop' | 'sfmworkshop';// TODO: add tournament medals source ?

export type Tf2ItemSortDirection = {
	source: Tf2ItemSource;
	direction: SortDirection;
}

export type Tf2ItemSortField = {
	source: Tf2ItemSource;
	field: SortField;
}
