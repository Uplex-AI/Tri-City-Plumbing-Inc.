import { handle } from 'hono/cloudflare-pages';
import { createApp } from '../../worker/app';

export const onRequest = handle(createApp());
