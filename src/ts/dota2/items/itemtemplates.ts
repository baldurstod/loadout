import { JSONObject } from 'harmony-types';
import { Dota2ItemDefinition, Dota2ItemTemplate } from './itemtemplate';

export class Dota2ItemTemplates {
	static #templates = new Map<string, Dota2ItemTemplate>();
	static #templatesByName = new Map<string, string>();

	static addTemplate(templateJSON: JSONObject): void {
		// eslint-disable-next-line @typescript-eslint/no-base-to-string
		this.#templates.set(String(templateJSON.id), new Dota2ItemTemplate(templateJSON as Dota2ItemDefinition));
		// eslint-disable-next-line @typescript-eslint/no-base-to-string
		this.#templatesByName.set(templateJSON.name as string, String(templateJSON.id));
	}

	static getTemplate(id: string): Dota2ItemTemplate | undefined {
		return this.#templates.get(id);
	}

	static getTemplateByName(name: string): string | undefined {
		return this.#templatesByName.get(name);
	}

	static getTemplates(): Map<string, Dota2ItemTemplate> {
		return this.#templates;
	}
}
