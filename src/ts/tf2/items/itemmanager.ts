import { WeaponManager, WeaponManagerEvents } from 'harmony-3d-utils';
import { OptionsManager, OptionsManagerEvents } from 'harmony-browser-utils';
import { setLegacyWarpaint, Tf2ItemId } from 'harmony-tf2-utils';
import { JSONObject } from 'harmony-types';
import { fetchApi, Map2, Map3, Map3Iterator, Set3 } from 'harmony-utils';
import { getSortDirectionAsNumber, SortDirection, SortField } from '../../common';
import { Tf2Character } from '../characters/character';
import { FIRST_LEGACY_WARPAINT, LAST_LEGACY_WARPAINT, TF2_REPOSITORY, WORKSHOP_UGC_IMG_PREFIX, WORKSHOP_URL } from '../constants';
import { ItemFilterAttribute, SetItemFilter, Tf2ItemSource, Tf2LoadoutController } from '../controller';
import { Tf2Effect } from '../effects/effect';
import { Tf2EffectTemplate, Tf2EffectType } from '../effects/effecttemplate';
import { Tf2Item } from './item';
import { ItemFilterResult, Tf2ItemFilter } from './itemfilter';
import { Tf2ItemTemplate } from './itemtemplate';

export enum SfmSortField {
	Index = 'sfm-index',
	Name = 'sfm-name',
	Subscriptions = 'sfm-subscriptions',
	Updated = 'sfm-updated',
	Created = 'sfm-created',
	Random = 'sfm-random'
}

export class Tf2ItemManager {
	static readonly #filters = new Tf2ItemFilter();
	static #currentCharacter: Tf2Character | null = null;
	//static #characterClass: Tf2Class | null = null;
	static #lang = 'english';
	static readonly #itemTemplates = new Map3<Tf2ItemSource, Tf2ItemId/*item id*/, number/*style*/, Tf2ItemTemplate/*template*/>();
	static readonly #effectTemplates = new Map2<Tf2EffectType, number, Tf2EffectTemplate>();
	static #loadItemsPromise?: Promise<void>;
	static #initMedalsPromise?: Promise<void>;
	static #initWorkshopPromise?: Promise<void>;
	static #initSfmWorkshopPromise?: Promise<void>;
	static readonly #itemCollections = new Set<string>();
	static readonly #equipRegions = new Set<string>();
	static #sortingDirection = new Map<Tf2ItemSource, SortDirection>([['tf2', 'ascending'], ['tf2workshop', 'descending'], ['sfmworkshop', 'descending']]);
	static #sfmRequest = 0;
	static #sortField = new Map<Tf2ItemSource, SortField>([['tf2', 'index'], ['tf2workshop', 'index'], ['sfmworkshop', 'updated']]);
	static #randomOrder = new Map2<string, string, number>();
	static workshopUrl = WORKSHOP_URL;

	static {
		this.#initListeners();
		this.#updateSortField();
	}

	static setCurrentCharacter(character: Tf2Character): void {
		this.#currentCharacter = character;
		Tf2LoadoutController.dispatchEvent('filtersupdated');
	}

	/*
	static setCharacterClass(characterClass: Tf2Class): void {
		this.#characterClass = characterClass;
		Tf2LoadoutController.dispatchEvent<void>('filtersupdated');
	}
	*/

	static setLang(lang: string): void {
		this.#lang = lang;
	}

	static #initListeners(): void {
		Tf2LoadoutController.addEventListener('setitemfilter', event => this.#setItemFilter(event.detail));
		Tf2LoadoutController.addEventListener('setitemsortdirection', event => {
			this.#sortingDirection.set(event.detail.source, event.detail.direction);
			this.#updateSortField();
		});
		Tf2LoadoutController.addEventListener('setitemsortfield', event => {
			this.#sortField.set(event.detail.source, event.detail.field);
			this.#updateSortField();
		});

		Tf2LoadoutController.addEventListener('itempinned', event => this.#pinItem(event.detail.item, event.detail.pinned));

		Tf2LoadoutController.addEventListener('itemadded', () => Tf2LoadoutController.dispatchEvent('filtersupdated'));
		Tf2LoadoutController.addEventListener('itemremoved', () => Tf2LoadoutController.dispatchEvent('filtersupdated'));

		Tf2LoadoutController.addEventListener('inititems', () => { void this.initItems() });

		WeaponManager.addEventListener(WeaponManagerEvents.AddWarpaint, event => {
			const detail = (event as CustomEvent).detail as {
				p1: string;
				p2: string;
				p3: string;
				p4: string;
			};

			void this.#addWarpaint('tf2', String(detail.p1), 0/*TODO: check if a style 0 is OK*/, String(detail.p2), detail.p3, detail.p4);
		});

		// TODO: remove OptionsManagerEvents
		// eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
		OptionsManagerEvents.addEventListener('app.items.pinned', event => this.#setPinned((event as CustomEvent).detail.value as string[]));

		OptionsManagerEvents.addEventListener('app.items.filter.sfm.*', () => {
			//this.#updateSfmFilter();
			Tf2LoadoutController.dispatchEvent('filtersupdated');
		});

		OptionsManagerEvents.addEventListener('app.items.filter.text', () => {
			//this.#updateSfmFilter();
		});
	}

	static #setItemFilter(filter: SetItemFilter): void {
		this.#filters.setAttribute(filter.attribute, filter.value);

		if (filter.attribute == ItemFilterAttribute.Workshop) {
			void this.initWorkshopItems();
		}

		if (filter.attribute == ItemFilterAttribute.SfmWorkshop) {
			void this.#initSfmWorkshopItems();
		}

		if (filter.attribute == ItemFilterAttribute.TournamentMedals) {
			void this.initTournamentMedals();
		}
		this.#updateSortField();
		Tf2LoadoutController.dispatchEvent('filtersupdated');
	}

	static getItems(): Map3<string, Tf2ItemId, number, Tf2ItemTemplate> {
		return new Map3<string, Tf2ItemId, number, Tf2ItemTemplate>(this.#itemTemplates);
	}

	static getItemsBySource(source: Tf2ItemSource): Map<Tf2ItemId, Map<number, Tf2ItemTemplate | undefined>> {
		return new Map<Tf2ItemId, Map<number, Tf2ItemTemplate | undefined>>(this.#itemTemplates.getSubMap(source));
	}

	static getItemTemplate(source: Tf2ItemSource, id: Tf2ItemId, style: number): Tf2ItemTemplate | null {
		return this.#itemTemplates.get(source, String(id), style) ?? null;
	}

	static getEffectTemplate(type: Tf2EffectType, id: number): Tf2EffectTemplate | null {
		return this.#effectTemplates.get(type, id) ?? null;
	}

	static getEffectTemplateById(id: number): [Tf2EffectType, Tf2EffectTemplate] | null {
		for (const [effectType, effectId, template] of this.#effectTemplates) {
			if (id == effectId) {
				return [effectType, template];
			}
		}
		return null;
	}

	static getEffectTemplateBySystem(system: string): [Tf2EffectType, number, Tf2EffectTemplate] | null {
		for (const [effectType, effectId, template] of this.#effectTemplates) {
			if (system == template.getSystem()) {
				return [effectType, effectId, template];
			}
		}
		return null;
	}

	static getFilteredItems(excluded: { e: number }/*TODO: find a better way to do that*/): [Map3<Tf2ItemSource, Tf2ItemId, number, Tf2ItemTemplate>, Map3<Tf2ItemSource, Tf2ItemId, number, Tf2ItemTemplate>] {
		const filteredItems = new Map3<Tf2ItemSource, Tf2ItemId, number, Tf2ItemTemplate>();
		const conflictingItems = new Map3<Tf2ItemSource, Tf2ItemId, number, Tf2ItemTemplate>();
		excluded.e = 0;

		const activeItems = new Set<Tf2Item>;

		if (this.#currentCharacter) {
			for (const [, , , item] of this.#currentCharacter.items) {
				activeItems.add(item);
			}
		}

		for (const [source, id, style, itemTemplate] of this.#itemTemplates) {
			const match = this.#filters.matchFilter(itemTemplate, excluded, this.#currentCharacter?.characterClass ?? null, activeItems)
			if (match == ItemFilterResult.Ok || match == ItemFilterResult.Conflicting) {
				filteredItems.set(source, id, style, itemTemplate);
			}

			if (match == ItemFilterResult.Conflicting) {
				conflictingItems.set(source, id, style, itemTemplate);
			}
		}
		return [filteredItems, conflictingItems];
	}

	static getSelectedItems(): Set3<Tf2ItemSource, Tf2ItemId, number> {
		if (this.#currentCharacter) {
			const selectedItems = new Set3<Tf2ItemSource, Tf2ItemId, number>();

			for (const [source, id, style, item] of this.#currentCharacter.items) {
				selectedItems.add(source, id, style);
			}

			return selectedItems;
		} else {
			return new Set3<Tf2ItemSource, Tf2ItemId, number>();
		}
	}

	static getSelectedEffects(): Set<Tf2Effect> {
		if (this.#currentCharacter) {
			const selectedEffects = new Set<Tf2Effect>();

			for (const effect of this.#currentCharacter.effects) {
				selectedEffects.add(effect);
			}

			return selectedEffects;
		} else {
			return new Set<Tf2Effect>();
		}
	}

	static getConflictingItems(): Set3<Tf2ItemSource, Tf2ItemId, number> {
		if (this.#currentCharacter) {
			const conflictingItems = new Set3<Tf2ItemSource, Tf2ItemId, number>();

			for (const [source1, id1, style1, item1] of this.#currentCharacter.items) {
				for (const [source2, id2, style2, item2] of this.#currentCharacter.items) {
					if (item1 != item2 && item1.isConflicting(item2)) {
						conflictingItems.add(source1, id1, style1);
						conflictingItems.add(source2, id2, style2);
					}
				}
			}

			return conflictingItems;
		} else {
			return new Set3<Tf2ItemSource, Tf2ItemId, number>();
		}
	}

	static initItems(): Promise<void> {
		if (!this.#loadItemsPromise) {
			this.#loadItemsPromise = new Promise((resolve) => {
				const url = `${TF2_REPOSITORY}generated/items/items_${this.#lang}.json?t=${new Date().getTime()}`;
				void fetch(new Request(url)).then((response) => {
					void response.json().then((json: JSONObject) => {
						if (json) {
							this.#initItems2('tf2', json.items as JSONObject);
							this.#initEffects(json.systems as JSONObject);
							Tf2LoadoutController.dispatchEvent('itemsloaded');
							Tf2LoadoutController.dispatchEvent('systemsloaded');
							resolve();
						}
					})
				});
			});
		}
		return this.#loadItemsPromise;
	}

	static #initItems2(source: Tf2ItemSource, itemList: JSONObject, tournamentMedals = false): void {
		//this.#systemList = itemList.systems as JSONObject;
		/*
				let keysSorted = Object.keys(itemList).sort(function (a, b) {
					let aa = a.split('~');
					let bb = b.split('~');
					let aaa = Number(aa[0]);
					let bbb = Number(bb[0]);
					if (aaa > bbb) {
						return 1;
					} else if (aaa < bbb) {
						return -1;
					} else {
						aaa = Number(aa[1]);
						bbb = Number(bb[1]);
						if (aaa > bbb) {
							return 1;
						} else if (aaa < bbb) {
							return -1;
						}
						return 0;
					}
				}
				)
				*/

		for (const itemIndexStyle in itemList) {
			//let keywords = '';
			const itemDefinition = itemList[itemIndexStyle] as JSONObject;
			itemDefinition.is_tournament_medal = tournamentMedals;

			const [itemIndex, itemStyle] = idToIdStyle(itemIndexStyle);

			//console.error('initItems2', itemIndex, itemDefinition);

			const itemTemplate = new Tf2ItemTemplate(source, itemIndex, itemStyle, itemDefinition);
			//item.id = itemIndex;

			this.#itemTemplates.set(source, itemIndex, itemStyle, itemTemplate);

			const collection = itemTemplate.getCollection();
			if (collection) {
				if (!itemTemplate.getHide()) {
					this.#itemCollections.add(collection);
				}
				itemTemplate.addKeyword(collection);
			}

			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			const it: any/*TODO:better type*/ = {};
			//it.view = this.#createItemView(item, it);
			// eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
			it.item = itemTemplate;
			/*
			if (item.hide) {
				it.hide = true;
			}
			*/
			//this.#itemTemplates.set(itemIndex, it);

			//if (item.player_bodygroups) {
			//keywords = item.player_bodygroups.join(' ');//TODO
			//}
			for (const equipRegion of itemTemplate.equipRegions) {
				//let region = (itemTemplate.equip_regions as JSONArray)[i];
				//keywords += equipRegion;
				itemTemplate.addKeyword(equipRegion);
				//this.addFilterOption(equipRegion as string);
				this.#equipRegions.add(equipRegion);
			}

			const itemSlot = itemTemplate.getItemSlot();
			if (itemSlot) {// TODO: slots per class
				itemTemplate.addKeyword(itemSlot);
				//this.addFilterOption(itemTemplate.item_slot as string);
			}

			const grade = itemTemplate.getGrade();
			if (grade) {
				itemTemplate.addKeyword(grade);
			}
			//itemTemplate.keywords = keywords;

			//characters[c.npc].modelName = c.model;
		}

		//this.dispatchEvent(new CustomEvent('itemsInitialized'));
		//this.#applyFilter();
		//this.#sortItems();
		//this.#updateFilters();
	}

	static #initEffects(systemList: JSONObject): void {
		for (const effectType in systemList) {
			const group = systemList[effectType] as JSONObject;
			for (const effectIndex in group) {
				const effectIndexN = Number(effectIndex);
				this.#effectTemplates.set(effectType as Tf2EffectType, effectIndexN, new Tf2EffectTemplate(effectType as Tf2EffectType, effectIndexN, group[effectIndex] as JSONObject));
			}
		}
	}

	static getEffects(type: Tf2EffectType): Map<number, Tf2EffectTemplate> {
		return new Map<number, Tf2EffectTemplate>(this.#effectTemplates.getSubMap(type));
	}

	static #pinItem(item: Tf2ItemTemplate, isPinned: boolean): void {
		const pinned: Tf2ItemId[] = OptionsManager.getItem('app.items.pinned') as Tf2ItemId[] ?? [];
		const index = pinned.indexOf(item.id);
		if (isPinned) {
			if (index == -1) {
				pinned.push(item.id);
			}
		} else {
			pinned.splice(index, 1);
		}

		OptionsManager.setItem('app.items.pinned', pinned as string[]);
	}

	static #setPinned(pinned: (string | [string, string])[]): void {
		this.#filters.pinned.clear();
		for (const p of pinned) {
			if (typeof p === 'string') {
				this.#filters.pinned.add('tf2', p);
			} else {
				this.#filters.pinned.add(p[0] as Tf2ItemSource, p[1]);
			}
		}
		Tf2LoadoutController.dispatchEvent('filtersupdated');
	}

	/*
	static #handleItemClicked(template: ItemTemplate): void {
		const currentCharacter = CharacterManager.getCurrentCharacter();

		if (currentCharacter) {
			currentCharacter.toggleItem(template);
		} else {
			//const item = new Item(template);
			//item.loadModel();
			Loadout.addItem(template.id);
		}
	}
	*/

	static #updateSortField(): void {
		let sortingDirection: number = getSortDirectionAsNumber(this.#sortingDirection.get('tf2')!);
		let sortingField: SortField = this.#sortField.get('tf2')!;
		if (this.#filters.workshop) {
			sortingDirection = getSortDirectionAsNumber(this.#sortingDirection.get('tf2workshop')!);
			sortingField = this.#sortField.get('tf2workshop')!;
		}
		if (this.#filters.sfmWorkshop) {
			sortingDirection = getSortDirectionAsNumber(this.#sortingDirection.get('sfmworkshop')!);
			sortingField = this.#sortField.get('sfmworkshop')!;
		}

		switch (sortingField) {
			case 'name':
				this.#sortByName(sortingDirection);
				break;
			case 'index':
				this.#sortByIndex(sortingDirection);
				break;
			case 'slot':
				this.#sortBySlot(sortingDirection);
				break;
			case 'subscriptions':
				this.#sortBySubscriptions(sortingDirection);
				break;
			case 'updated':
				this.#sortByLastUpdate(sortingDirection);
				break;
			case 'created':
				this.#sortByCreationTime(sortingDirection);
				break;
			case 'random':
				this.#sortRandom();
				break;
			default: console.error(`unsupported field: ${sortingField as string}`);
				break;
		}
	}

	static #sortByName(sortingDirection: number): void {
		this.#itemTemplates[Symbol.iterator] = function* (): Map3Iterator<[Tf2ItemSource, Tf2ItemId, number, Tf2ItemTemplate]> {
			yield* [...this.entries()].sort(
				(a, b) => {
					const aname = a[3].name.toLowerCase();
					const bname = b[3].name.toLowerCase();
					return aname < bname ? -sortingDirection : sortingDirection;
				}
			);
		}
	}

	static #sortBySlot(sortingDirection: number): void {
		this.#itemTemplates[Symbol.iterator] = function* (): Map3Iterator<[Tf2ItemSource, Tf2ItemId, number, Tf2ItemTemplate]> {
			yield* [...this.entries()].sort(
				(a, b) => {
					const aSlot = a[3].getItemSlot() ?? '';
					const bSlot = b[3].getItemSlot() ?? '';

					if (aSlot < bSlot) {
						return -sortingDirection;
					}
					if (aSlot > bSlot) {
						return sortingDirection;
					}
					const aname = a[3].name;
					const bname = b[3].name;
					return aname < bname ? -sortingDirection : sortingDirection;
				}
			);
		}
	}

	static #sortBySubscriptions(sortingDirection: number): void {
		this.#itemTemplates[Symbol.iterator] = function* (): Map3Iterator<[Tf2ItemSource, Tf2ItemId, number, Tf2ItemTemplate]> {
			yield* [...this.entries()].sort(
				(a, b) => {
					const aSubscription = a[3].getSubscriptions() ?? 0;
					const bSubscription = b[3].getSubscriptions() ?? 0;

					if (aSubscription < bSubscription) {
						return -sortingDirection;
					}
					if (aSubscription > bSubscription) {
						return sortingDirection;
					}
					const aname = a[3].name;
					const bname = b[3].name;
					return aname < bname ? -sortingDirection : sortingDirection;
				}
			);
		}
	}

	static #sortByCreationTime(sortingDirection: number): void {
		this.#itemTemplates[Symbol.iterator] = function* (): Map3Iterator<[Tf2ItemSource, Tf2ItemId, number, Tf2ItemTemplate]> {
			yield* [...this.entries()].sort(
				(a, b) => {
					const aSubscription = a[3].getCreated() ?? 0;
					const bSubscription = b[3].getCreated() ?? 0;

					if (aSubscription < bSubscription) {
						return -sortingDirection;
					}
					if (aSubscription > bSubscription) {
						return sortingDirection;
					}
					const aname = a[3].name;
					const bname = b[3].name;
					return aname < bname ? -sortingDirection : sortingDirection;
				}
			);
		}
	}

	static #sortByLastUpdate(sortingDirection: number): void {
		this.#itemTemplates[Symbol.iterator] = function* (): Map3Iterator<[Tf2ItemSource, Tf2ItemId, number, Tf2ItemTemplate]> {
			yield* [...this.entries()].sort(
				(a, b) => {
					const aSubscription = a[3].getUpdated() ?? 0;
					const bSubscription = b[3].getUpdated() ?? 0;

					if (aSubscription < bSubscription) {
						return -sortingDirection;
					}
					if (aSubscription > bSubscription) {
						return sortingDirection;
					}
					const aname = a[3].name;
					const bname = b[3].name;
					return aname < bname ? -sortingDirection : sortingDirection;
				}
			);
		}
	}

	static #sortRandom(): void {
		// eslint-disable-next-line @typescript-eslint/no-this-alias
		const self = this;
		this.#itemTemplates[Symbol.iterator] = function* (): Map3Iterator<[Tf2ItemSource, Tf2ItemId, number, Tf2ItemTemplate]> {
			yield* [...this.entries()].sort(
				(a, b) => {
					let order = self.#randomOrder.get(a[0], b[0]);
					if (order === undefined) {
						order = Math.random() - 0.5;
						self.#randomOrder.set(a[0], b[0], order);
					}
					return order;
				}
			);
		}
	}

	static #sortByIndex(sortingDirection: number): void {
		this.#itemTemplates[Symbol.iterator] = function* (): Map3Iterator<[Tf2ItemSource, Tf2ItemId, number, Tf2ItemTemplate]> {
			yield* [...this.entries()].sort(
				(a, b) => {
					if (a[3].name.toLowerCase().includes('romevision')) {
						return 1;
					}
					if (b[3].name.toLowerCase().includes('romevision')) {
						return -1;
					}

					const aId = a[3].id;
					const bId = b[3].id;
					const aId2 = parseInt(aId as string, 10);//TODO: remove this line once we get rid of string ids
					const bId2 = parseInt(bId as string, 10);//TODO: remove this line once we get rid of string ids

					if (aId2 == bId2) {
						return 0;
					}

					return aId2 < bId2 ? -sortingDirection : sortingDirection;
				}
			);
		}
	}

	static getCollections(): Set<string> {
		return new Set(this.#itemCollections);
	}

	static async #addWarpaint(source: Tf2ItemSource, itemId: Tf2ItemId, style: number, warpaintId: string, weaponName: string, descToken: string): Promise<void> {
		let template = this.getItemTemplate(source, itemId, style);
		if (!template) {
			itemId += '~0';
			template = this.getItemTemplate(source, itemId, style);
		}
		if (template) {
			if ((Number(itemId) >= FIRST_LEGACY_WARPAINT) && (Number(itemId) <= LAST_LEGACY_WARPAINT)) {//old warpaints
				const weaponId = await this.#getWeaponByModel(await template.getModel(''/*TODO: set this parameter optional*/) ?? '');
				if (weaponId !== null) {
					await this.#addWarpaint(source, weaponId, style, warpaintId, weaponName, descToken);
					setLegacyWarpaint(Number(itemId), weaponId as string);
				}
			} else {
				template.addWarpaint(warpaintId, weaponName, descToken);
			}
		} else {
			console.error('weapon not found %i', itemId);
		}
	}

	static async #getWeaponByModel(path: string): Promise<Tf2ItemId | null> {
		for (const [, i, , template] of this.#itemTemplates) {
			if (template.isWarPaintable() && await template.getModel('') == path) {
				return i;
			}
		}
		return null;
	}

	static async initWorkshopItems(): Promise<void> {
		if (!this.#initWorkshopPromise) {
			this.#initWorkshopPromise = new Promise<void>((resolve): void => {
				void (async (): Promise<void> => {
					const { response } = await fetchApi<JSONObject>(this.workshopUrl, 'get-items', 1);
					//const json = await result.response.result;
					if (response.success) {
						this.#addWorkshopItems(response.result!)
					}

					Tf2LoadoutController.dispatchEvent('itemsloaded');
					resolve();
				})()
			});
		}
		await this.#initWorkshopPromise;
	}

	static #addWorkshopItems(responseJson: JSONObject): void {
		if (!responseJson) {
			return;
		}

		const itemList = responseJson.items as JSONObject[];
		if (!itemList) {
			return;
		}

		for (const item of itemList) {
			// eslint-disable-next-line @typescript-eslint/no-base-to-string
			item.id = String(item.publishedfileid);
			//item.image_inventory = item.preview_url;
			if ((item.preview_url as string)?.startsWith('/')) {
				item.image_inventory = WORKSHOP_UGC_IMG_PREFIX + (item.preview_url as string);
			} else {
				item.image_inventory = item.preview_url;
			}
			item.is_workshop = true;
			item.name = item.title;
			item.workshopMetadata = null;
			item.paintable = true;// We don't have any clue about this

			// Create used_by_classes list from tags
			if (item.tags) {
				item.used_by_classes = {};
				//const tagList = (item.tags as string).split(';');
				for (const tag of item.tags as string[]) {
					//const tag = tagList[tagIndex];
					switch (tag) {
						case 'Demoman':
						case 'Engineer':
						case 'Heavy':
						case 'Medic':
						case 'Pyro':
						case 'Scout':
						case 'Sniper':
						case 'Soldier':
						case 'Spy':
							item.used_by_classes[tag.toLowerCase()] = 1;
							break;
					}
				}
			}

			const itemTemplate = new Tf2ItemTemplate('tf2workshop', item.id, item.style as number, item);
			this.#itemTemplates.set('tf2workshop', itemTemplate.id, itemTemplate.getStyle(), itemTemplate);

			//const keywords = '';
			if (item.player_bodygroups) {
				//keywords = item.player_bodygroups.join(' ');//TODO
			}
		}
	}

	static async #initSfmWorkshopItems(): Promise<void> {
		if (!this.#filters.sfmWorkshop) {
			return;
		}

		if (!this.#initSfmWorkshopPromise) {
			this.#initSfmWorkshopPromise = new Promise<void>((resolve): void => {
				void (async (): Promise<void> => {
					const response = await fetch('__sfmEndpoint__/api', {
						method: 'POST',
						headers: {
							'Content-Type': 'application/json',
						},
						body: JSON.stringify({
							action: 'get-item-list',
							version: 1,
							/*
							params: {
								filter: getSfmFilter(),
								sort: getSfmSort(),
							},
							*/
						}),
					});
					const json = await response.json() as JSONObject;
					if (json) {
						this.#addSfmWorkshopItems(json)
					}

					Tf2LoadoutController.dispatchEvent('sfmitemsloaded');
					resolve();
				})()
			});
		}
		await this.#initSfmWorkshopPromise;
	}

	static #addSfmWorkshopItems(responseJson: JSONObject): void {
		if (!responseJson) {
			return;
		}

		if (!responseJson.result || !responseJson.success) {
			return;
		}

		const itemList = (responseJson.result as JSONObject)?.items as JSONObject[];
		if (!itemList) {
			return;
		}

		for (const item of itemList) {
			// eslint-disable-next-line @typescript-eslint/no-base-to-string
			item.id = String(item.publishedfileid);
			if ((item.preview_url as string)?.startsWith('/')) {
				item.image_inventory = WORKSHOP_UGC_IMG_PREFIX + (item.preview_url as string);
			} else {
				item.image_inventory = item.preview_url;
			}
			item.is_sfm_workshop = true;
			item.name = item.title;
			item.workshopMetadata = null;
			item.paintable = false;

			const itemTemplate = new Tf2ItemTemplate('sfmworkshop', item.id, 0, item);
			this.#itemTemplates.set('sfmworkshop', itemTemplate.id, itemTemplate.getStyle(), itemTemplate);

			//const keywords = '';
			if (item.player_bodygroups) {
				//keywords = item.player_bodygroups.join(' ');//TODO
			}
		}
	}

	static async initTournamentMedals(): Promise<void> {
		if (!this.#initMedalsPromise) {
			this.#initMedalsPromise = new Promise<void>((resolve): void => {
				void (async (): Promise<void> => {
					const response = await fetch(`${TF2_REPOSITORY}generated/items/medals_${this.#lang}.json`);
					const json = await response.json() as JSONObject;
					if (json) {
						this.#initItems2('tf2', json.items as JSONObject, true);
					}
					Tf2LoadoutController.dispatchEvent('itemsloaded');
					resolve();
				})()
			});
		}
		await this.#initMedalsPromise;
	}
}

/** TODO: remove this function */
export function idToIdStyle(id: string): [number, number] {
	const arr = id.split('~');
	if (arr.length === 1) {
		return [Number(id), 0];
	}
	return [Number(arr[0]), Number(arr[1])];
}
