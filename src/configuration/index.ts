import path from 'node:path';
import process from 'node:process';
import dotenv from 'dotenv';
import {z} from 'zod';

export const ENVS = ['LOCAL', 'DEV', 'PREPROD', 'PROD', 'TEST'] as const;
export type EnvType = (typeof ENVS)[number];

export const LOG_LEVELS = ['error', 'warning', 'notice', 'info', 'debug'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

const dotenvPath = process.env['CONFIG_PATH']
	? path.resolve(process.cwd(), process.env['CONFIG_PATH'])
	: undefined;

if (dotenvPath) {
	console.log(`Loading env variables from "${dotenvPath}"`);
}

dotenv.config(dotenvPath ? {path: dotenvPath} : undefined);

/** Every variable has a default value. An invalid value stops the application at startup. */
const environmentSchema = z.object({
	APP_ENV: z.enum(ENVS).default('PROD'),
	PORT: z.coerce.number().int().min(0).max(65_535).default(8080),
	SERVER_TIMEOUT: z.coerce.number().int().default(3000),
	DB_URI: z.string().default('./database.db'),
	LOG_LEVEL: z.enum(LOG_LEVELS).default('warning'),
	LOG_FORMAT: z.string().default('tiny'),
	SOURCE_MAP: z.stringbool().default(false),
});

const environment = environmentSchema.parse(process.env);

export const CONFIG = {
	app: {env: environment.APP_ENV},
	server: {port: environment.PORT, timeout: environment.SERVER_TIMEOUT},
	db: {url: environment.DB_URI},
	log: {level: environment.LOG_LEVEL, format: environment.LOG_FORMAT},
	debug: {sourcemap: environment.SOURCE_MAP},
} as const;

export type Config = typeof CONFIG;
