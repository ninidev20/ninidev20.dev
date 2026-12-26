// Un llavero de mentira que firma como lo haría un celular: así se prueban las cuentas sin navegador.
import { createHash, generateKeyPairSync, randomBytes, sign, type KeyObject } from 'node:crypto';

const b64 = (b: Uint8Array) => Buffer.from(b).toString('base64url'), sha = (d: string | Uint8Array) => createHash('sha256').update(d).digest();
/** Lo justo de CBOR para una llave: enteros, bytes, textos y mapas. */
function cbor(x: unknown): Buffer {
	const cabeza = (t: number, n: number) => (n < 24 ? Buffer.from([(t << 5) | n]) : n < 256 ? Buffer.from([(t << 5) | 24, n]) : Buffer.from([(t << 5) | 25, n >> 8, n & 255]));
	if (typeof x === 'number') return x >= 0 ? cabeza(0, x) : cabeza(1, -1 - x);
	if (typeof x === 'string') return Buffer.concat([cabeza(3, Buffer.byteLength(x)), Buffer.from(x)]);
	if (x instanceof Uint8Array) return Buffer.concat([cabeza(2, x.length), x]);
	const l = [...(x as Map<unknown, unknown>)];
	return Buffer.concat([cabeza(5, l.length), ...l.flatMap(([k, v]) => [cbor(k), cbor(v)])]);
}
export class Llavero {
	readonly id = randomBytes(16);
	private privada: KeyObject; private x: Buffer; private y: Buffer; private usos = 0; private dueno = '';
	constructor(public origen = 'https://juego.prueba') { const k = generateKeyPairSync('ec', { namedCurve: 'P-256' }), j = k.publicKey.export({ format: 'jwk' }); this.privada = k.privateKey; this.x = Buffer.from(j.x!, 'base64url'); this.y = Buffer.from(j.y!, 'base64url'); }
	private datos(rp: string, nueva: boolean) {
		const n = Buffer.alloc(4); n.writeUInt32BE(++this.usos);
		const base: Uint8Array[] = [sha(rp), Buffer.from([nueva ? 0x45 : 0x05]), n];
		if (nueva) base.push(Buffer.alloc(16), Buffer.from([0, this.id.length]), this.id, cbor(new Map<number, unknown>([[1, 2], [3, -7], [-1, 1], [-2, this.x], [-3, this.y]])));
		return Buffer.concat(base);
	}
	private cliente(type: string, challenge: string) { return Buffer.from(JSON.stringify({ type, challenge, origin: this.origen, crossOrigin: false })); }
	crear(o: { challenge: string; rp: { id?: string }; user: { id: string } }) {
		const c = this.cliente('webauthn.create', o.challenge), a = this.datos(o.rp.id!, true);
		this.dueno = o.user.id;
		return { id: b64(this.id), rawId: b64(this.id), type: 'public-key', clientExtensionResults: {}, response: { clientDataJSON: b64(c), attestationObject: b64(cbor(new Map<string, unknown>([['fmt', 'none'], ['attStmt', new Map()], ['authData', a]]))), transports: ['internal'] } };
	}
	entrar(o: { challenge: string; rpId?: string }) {
		const c = this.cliente('webauthn.get', o.challenge), a = this.datos(o.rpId!, false);
		return { id: b64(this.id), rawId: b64(this.id), type: 'public-key', clientExtensionResults: {}, response: { clientDataJSON: b64(c), authenticatorData: b64(a), signature: b64(sign('sha256', Buffer.concat([a, sha(c)]), this.privada)), userHandle: this.dueno } };
	}
}
