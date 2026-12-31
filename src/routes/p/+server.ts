import { redirect } from '@sveltejs/kit';
export const prerender = false;
export function GET() {
	redirect(302, '/pumzaka/?desde=youtube');
}
