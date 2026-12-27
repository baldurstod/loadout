import { Tf2ItemId } from 'harmony-tf2-utils';
import { Set2 } from 'harmony-utils';
import { Tf2CharactersList, Tf2Class, Tf2Classes } from '../characters/characters';
import { ItemFilterAttribute, Tf2ItemSource } from '../controller';
import { hasConflict } from './hasconflict';
import { Tf2Item } from './item';
import { Tf2ItemTemplate } from './itemtemplate';

export enum ItemFilterResult {
	Ok,
	ExcludedClass,
	ExcludedTag,
	ExcludedFilter,
	Conflicting,
}

export class Tf2ItemFilter {
	id?: Tf2ItemId;
	name?: string;
	selected = false;
	workshop = false;
	sfmWorkshop = false;
	sfmUniverse = '';
	sfmModels = '';
	hideConflict?: boolean;
	tournamentMedals = false;
	showMultiClass = true;
	showOneClass = true;
	showAllClass = true;
	doNotFilterPerClass = false;
	readonly pinned = new Set2<Tf2ItemSource, Tf2ItemId>();
	paintable?: boolean;
	warpaintable?: boolean;
	halloween?: boolean;
	displayMedals = false;
	displayWeapons = false;
	displayCosmetics = false;
	displayTaunts = false;
	collection?: string;
	readonly classes = new Set<Tf2Classes>();
	// Filter out all items
	rejectAll = false;

	matchFilter(item: Tf2ItemTemplate, excludedItems: { e: number }, characterClass: Tf2Class | null, activeItems: Set<Tf2Item>): ItemFilterResult {
		if (this.rejectAll) {
			return ItemFilterResult.ExcludedFilter;
		}

		let ret = false;
		let highlightConflict = false;
		let isWeapon = false;
		let isTaunt = false;
		let name: string | undefined;
		if (characterClass !== null) {
			name = Tf2CharactersList.get(characterClass)?.name;
		}

		if (item.getHide()) {
			return ItemFilterResult.ExcludedFilter;
		}

		if (this.sfmWorkshop != item.isSfmWorkshop()) {
			return ItemFilterResult.ExcludedFilter;
		}

		if (item.isSfmWorkshop()) {
			if (this.pinned.has(item.source, item.id)) {
				return ItemFilterResult.Ok;
			}
		}

		switch (item.getItemSlotPerClass(name ?? 'scout'/*TODO: fix that*/)) {
			case 'primary':
			case 'secondary':
			case 'melee':
			case 'pda':
			case 'pda2':
			case 'building':
			case 'force_building':
				isWeapon = true;
				break;
			case 'taunt':
				isTaunt = true;
				break;
		}

		if (!item.isSfmWorkshop() && !this.doNotFilterPerClass && characterClass !== null && characterClass !== Tf2Class.None && characterClass !== Tf2Class.Empty && characterClass !== Tf2Class.CompareWarpaints && !item.isUsedByClass(characterClass)) {
			return ItemFilterResult.ExcludedClass;
		}

		if (this.classes.size) {
			// If classes is provided, check if the item has at least all the classes required
			if (!this.classes.isSubsetOf(item.getUsedByClasses())) {
				return ItemFilterResult.ExcludedClass;
			}
		}

		if (this.id !== undefined && this.id != 0) {
			if (this.id != item.id) {
				++excludedItems.e;
				return ItemFilterResult.ExcludedFilter;
			}
		}

		const f = this.name;
		let positive = false;
		if (f && f != '') {
			const filterArray = f.split(';');
			for (let f of filterArray) {
				f = f.trim();
				if (f == '' || f == '-') {
					continue;
				}
				let exclude = false;
				if (f.startsWith('-')) {
					exclude = true;
					f = f.slice(1);
				}
				//const keywords: string = item.keywords;
				const itemName = item.name;
				if (item.hasKeyword(f)) {
					if (exclude) {
						return ItemFilterResult.ExcludedClass;
					}
					ret = true;
				} else {
					if (exclude) {
						ret = true;
					}
				}
				if (itemName.toLowerCase().includes(f)) {
					if (exclude) {
						return ItemFilterResult.ExcludedClass;
					}
					ret = true;
				} else {
					if (exclude) {
						ret = true;
					}
				}

				if (!exclude && ret) {
					positive = true;
				}
			}
		} else {
			ret = true;
			positive = true;
		}

		if (!ret || !positive) {
			return ItemFilterResult.ExcludedClass;
		}

		if (item.isSfmWorkshop()) {
			const tags = item.getTags();


			let foundUniverse = false;
			let foundModels = false;

			for (const tag of tags) {
				const lowerTag = tag.toLowerCase();

				if (this.sfmUniverse.toLowerCase() === lowerTag) {
					foundUniverse = true;
				}

				if (this.sfmModels.toLowerCase() === lowerTag) {
					foundModels = true;
				}
			}

			if (this.sfmUniverse && !foundUniverse) {
				++excludedItems.e;
				return ItemFilterResult.ExcludedTag;
			}

			if (this.sfmModels && !foundModels) {
				++excludedItems.e;
				return ItemFilterResult.ExcludedTag;
			}

			return ItemFilterResult.Ok;
		}

		if (!isWeapon && this.paintable !== undefined && this.paintable != item.isPaintable()) {
			++excludedItems.e;
			return ItemFilterResult.ExcludedFilter;
		}

		if (isWeapon && this.warpaintable !== undefined && this.warpaintable != item.isWarPaintable()) {
			++excludedItems.e;
			return ItemFilterResult.ExcludedFilter;
		}

		//if (this.halloween !== undefined && (this.halloween && item.holiday_restriction == 'halloween_or_fullmoon')) {
		if (!(isWeapon || isTaunt) && this.halloween !== undefined && this.halloween != item.isHalloweenRestricted()) {
			++excludedItems.e;
			return ItemFilterResult.ExcludedFilter;
		}

		let filterWeapon = true;
		let filterMedal = true;
		let filterCosmetic = true;
		let filterTaunt = true;
		let isMedal = false;

		const itemTypeName = item.getItemTypeName();
		if (itemTypeName == 'Community Medal' || itemTypeName == 'Tournament Medal' || itemTypeName == 'Badge' || itemTypeName == 'Medallion' || itemTypeName == 'Func_Medal') {
			isMedal = true;
		}

		if (this.displayMedals) {
			//console.log(item);
			if (isMedal) {
				filterMedal = false;
			}
		}

		if (this.displayWeapons || this.displayCosmetics || this.displayTaunts) {
			if (isWeapon) {
				if (this.displayWeapons) {
					filterWeapon = false;
				}
			} else if (isTaunt) {
				if (this.displayTaunts) {
					filterTaunt = false;
				}
			} else {
				if (this.displayCosmetics) {
					if (!isMedal) {
						filterCosmetic = false;
					}
				}
			}
		}

		if (!item.isSfmWorkshop() && (filterWeapon && filterMedal && filterCosmetic && filterTaunt)) {
			++excludedItems.e;
			return ItemFilterResult.ExcludedFilter;
		}

		const useByClasses = item.classCount();
		if (!this.showOneClass && useByClasses == 1) {
			++excludedItems.e;
			return ItemFilterResult.ExcludedFilter;
		}
		if (!this.showMultiClass && useByClasses > 1 && useByClasses < 9) {
			++excludedItems.e;
			return ItemFilterResult.ExcludedFilter;
		}
		if (!this.showAllClass && useByClasses == 9) {
			++excludedItems.e;
			return ItemFilterResult.ExcludedFilter;
		}

		if (this.selected) {
			if (this.pinned.has(item.source, item.id)) {
				return ItemFilterResult.Ok;
			}
		}

		if (this.selected) {
			for (const itemId of activeItems) {
				if (itemId.id == item.id) {
					return ItemFilterResult.Ok;
				}
			}
			++excludedItems.e;
			return ItemFilterResult.ExcludedFilter;
		}

		if (this.collection) {
			if (this.collection != item.getCollection()) {
				++excludedItems.e;
				return ItemFilterResult.ExcludedFilter;
			}
		}

		if (this.tournamentMedals != (item.isTournamentMedal() == true)) {
			++excludedItems.e;
			return ItemFilterResult.ExcludedFilter;
		}

		if (this.hideConflict != undefined) {
			for (const characterItem of activeItems) {
				if (characterItem.id != item.id) {
					const equipRegions = item.equipRegions;
					//console.log(equipRegions);
					if (hasConflict(characterItem.getEquipRegions(), equipRegions)) {
						if (this.hideConflict) {
							++excludedItems.e;
							return ItemFilterResult.ExcludedFilter;
						} else {
							highlightConflict = true;
						}
					}
				}
				/*if (itemId == item.id) {
					return true;
				}*/
			}

			const arr = [];
			for (const activeItem of activeItems) {
				arr.push(activeItem);
			}

			let equip1: string[];
			let equip2: string[];

			for (const it of arr) {
				equip1 = it.getEquipRegions();
				if (it.id != item.id) {
					if (equip1) {
						equip2 = item.equipRegions;
						if (equip2) {
							//for (const k of equip1) {
							//for (const l of equip2) {
							if (hasConflict(equip1, equip2)) {
								if (this.hideConflict) {
									++excludedItems.e;
									return ItemFilterResult.ExcludedFilter;
								} else {
									highlightConflict = true;
								}
							}
							//}
							//}
						}
					}
				}
			}
		}

		if (this.workshop != item.isWorkshop()) {
			return ItemFilterResult.ExcludedClass;
		}

		if (this.sfmWorkshop != item.isSfmWorkshop()) {
			return ItemFilterResult.ExcludedClass;
		}

		if (highlightConflict) {
			return ItemFilterResult.Conflicting;
		}

		return ItemFilterResult.Ok;
	}

	setAttribute(attribute: ItemFilterAttribute, value: number | boolean | string | undefined /*| Set<Tf2Classes>*/): void {
		switch (attribute) {
			case ItemFilterAttribute.Id:
				if (value === undefined) {
					this.id = value;
				} else {
					this.id = Number(value);
				}
				break;
			case ItemFilterAttribute.Name:
				this.name = value as string;
				break;
			case ItemFilterAttribute.Selected:
				this.selected = value as boolean;
				break;
			case ItemFilterAttribute.Workshop:
				this.workshop = value as boolean;
				break;
			case ItemFilterAttribute.SfmWorkshop:
				this.sfmWorkshop = value as boolean;
				break;
			case ItemFilterAttribute.SfmUniverse:
				this.sfmUniverse = value as string;
				break;
			case ItemFilterAttribute.SfmModel:
				this.sfmModels = value as string;
				break;
			case ItemFilterAttribute.HideConflict:
				this.hideConflict = value as boolean;
				break;
			case ItemFilterAttribute.TournamentMedals:
				this.tournamentMedals = value as boolean;
				break;
			case ItemFilterAttribute.ShowMultiClass:
				this.showMultiClass = value as boolean;
				break;
			case ItemFilterAttribute.ShowOneClass:
				this.showOneClass = value as boolean;
				break;
			case ItemFilterAttribute.ShowAllClass:
				this.showAllClass = value as boolean;
				break;
			case ItemFilterAttribute.DoNotFilterPerClass:
				this.doNotFilterPerClass = value as boolean;
				break;
			case ItemFilterAttribute.Paintable:
				this.paintable = value as boolean;
				break;
			case ItemFilterAttribute.Warpaintable:
				this.warpaintable = value as boolean;
				break;
			case ItemFilterAttribute.Halloween:
				this.halloween = value as boolean;
				break;
			case ItemFilterAttribute.DisplayMedals:
				this.displayMedals = value as boolean;
				break;
			case ItemFilterAttribute.DisplayWeapons:
				this.displayWeapons = value as boolean;
				break;
			case ItemFilterAttribute.DisplayCosmetics:
				this.displayCosmetics = value as boolean;
				break;
			case ItemFilterAttribute.DisplayTaunts:
				this.displayTaunts = value as boolean;
				break;
			case ItemFilterAttribute.Collection:
				this.collection = value as string;
				break;
			/*
		case ItemFilterAttribute.Classes:
			this.classes.clear();
			for (const c of value as Set<Tf2Classes>) {
				this.classes.add(c);
			}
			break;
			*/
			default:
				throw new Error('unknown attribute ' + String(attribute));
		}
	}
}
