import { JSONObject, JSONValue } from 'harmony-types';

export type Dota2ItemDefinition = {
	id: number;
	baseItem?: string;
	name?: string;
	[key: string]: JSONValue;
}

export class Dota2ItemTemplate {
	#definition: Dota2ItemDefinition;

	constructor(definition: Dota2ItemDefinition) {
		this.#definition = definition;
	}

	get name(): string {
		return this.#definition.name ?? '';
	}

	get imageInventory(): string {
		return this.#definition.imageInventory as string;
	}

	get slot(): string {
		return (this.#definition.slot as string)?.toLowerCase();
	}

	get id(): string {
		return String(this.#definition.id);
	}

	getModelName(styleId: number, model = 0): string {
		const style = (this.#definition.styles as JSONObject)?.[styleId] as JSONObject;
		if (model == 0) {
			return (style?.model_player as string | undefined) ?? (this.#definition.modelPlayer as string | undefined) ?? '';
		} else {
			return (style?.['model_player' + model] as string | undefined) ?? (style?.model_player as string | undefined) ?? (this.#definition['modelPlayer' + model] as string | undefined) ?? (this.#definition.modelPlayer as string | undefined) ?? '';
		}
	}

	get repository(): string {
		return this.#definition.repository as string;
	}

	get isBaseItem(): boolean {
		return this.#definition.baseItem == '1';
	}

	get bundle(): string[] | undefined {
		return this.#definition.bundle as string[];
	}

	get assetModifiers(): JSONObject[] {
		return this.#definition.assetmodifiers as JSONObject[];
	}

	get rarity(): string | undefined {
		return this.#definition.rarity as string;
	}

	get skin(): string | undefined {
		return this.#definition.skin as string;
	}

	getSkin(styleId: number): number {
		const style = (this.#definition.styles as JSONObject)?.[styleId] as JSONObject;
		return Number(style?.skin as number | undefined ?? (this.#definition.skin as number | undefined) ?? 0);

	}

	hasStyles(): boolean {
		return Object.keys(this.#definition.styles ?? {}).length > 1;
	}

	getStyle(styleId: number): JSONObject {
		return (this.#definition.styles as JSONObject)?.[styleId] as JSONObject;
	}

	getStyles(): Map<string, JSONObject> {
		const ret = new Map<string, JSONObject>();
		const styles = this.#definition.styles as JSONObject;
		if (styles) {
			for (const styleId in styles) {
				ret.set(styleId, styles[styleId] as JSONObject);
			}
		}
		return ret;
	}
}
