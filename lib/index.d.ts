import { Context, Schema } from 'koishi';
export declare const name = "auto-exit-group";
export interface Config {
    allowedGroups: string[];
    interval: number;
    enabled: boolean;
}
export declare const Config: Schema<Config>;
export declare function apply(ctx: Context, config: Config): void;
