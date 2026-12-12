import { Dota2Item } from './items/item';

export type Dota2AssetModifierType =
	'activity'
	| 'additional_wearable'
	| 'entity_model'
	| 'hero_model_change'
	| 'model'
	| 'model_skin'
	| 'particle'
	| 'particle_create'
	| 'persona'
	| 'pet'
	| 'portrait_background_model'
	| 'courier'
	| 'courier_flying'
	| 'entity_clientside_model'
	| 'arcana_level'
	| 'bodygroup_visibility'
	| 'hero_scale'
	| 'icon_replacement_hero'
	| 'icon_replacement_hero_minimap'
	| 'ability_icon'
	| 'response_criteria'
	| 'chatwheel'
	| 'default_idle_expression'
	;

export type Dota2AssetModifierJSON = {
	modifier?: string,
	type?: Dota2AssetModifierType,
	style?: string,
	asset?: string,
	level?: string,
	persona?: string,
	skin?: string,
	loadout_default_offset?: string,
	value?: string,
}

export class Dota2AssetModifier {
	#item: Dota2Item | null;
	#definition: Dota2AssetModifierJSON;

	constructor(item: Dota2Item | null, definition: Dota2AssetModifierJSON) {
		this.#item = item;
		this.#definition = definition;
	}

	get item(): Dota2Item | null {
		return this.#item;
	}

	get type(): Dota2AssetModifierType | undefined {
		return this.#definition.type;
	}

	get asset(): string | undefined {
		return this.#definition.asset;
	}

	get modifier(): string | undefined {
		return this.#definition.modifier;
	}

	get persona(): string | undefined {
		return this.#definition.persona;
	}

	get skin(): string | undefined {
		return this.#definition.skin;
	}

	get style(): string {
		return this.#definition.style ?? "0";
	}

	get loadoutDefaultOffset(): string | undefined {
		return this.#definition.loadout_default_offset;
	}

	get level(): string | undefined {
		return this.#definition.level;
	}

	get value(): string | undefined {
		return this.#definition.value;
	}
}
