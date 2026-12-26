import { BaseManager } from './BaseManager';
import { AICharacter } from '../types';

export class AICharacterManager extends BaseManager {

    async fetch(): Promise<AICharacter[]> {
        return await this.client.rest.get<AICharacter[]>('/v1/ai/characters');
    }

    async fetchById(id: string): Promise<AICharacter> {
        return await this.client.rest.get<AICharacter>(`/v1/ai/characters/${id}`);
    }
}
