import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { basename, join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import AdmZip from 'adm-zip';
import { directusZipFiles } from '../index.js';
import type { IZipConfig } from '../types/types.js';

type StoredFile = { name: string; content: string };
type Uploaded = { zip: Buffer | null };

const extractEntries = (zip: Buffer | null) =>
  Object.fromEntries(
    new AdmZip(zip ?? Buffer.alloc(0))
      .getEntries()
      .map((entry) => [entry.entryName, entry.getData().toString()]),
  );

const createBackendConfig = (files: Record<string, StoredFile>, uploaded: Uploaded) =>
  ({
    ApiExtensionContext: {
      getSchema: async () => ({}),
      services: {
        AssetsService: class {
          async getAsset(id: string) {
            return {
              stream: Readable.from([files[id].content]),
              file: { filename_download: files[id].name },
              stat: {},
            };
          }
        },
        FilesService: class {
          async uploadOne(stream: Readable) {
            uploaded.zip = Buffer.concat(await stream.toArray());
            return 'zip-id';
          }
        },
      },
    },
  }) as unknown as IZipConfig;

const createDirectusServer = (files: Record<string, StoredFile>, uploaded: Uploaded) =>
  createServer(async (request, response) => {
    const [, resource, id] = new URL(
      request.url ?? '/',
      'http://localhost',
    ).pathname.split('/');
    if (request.method === 'POST') {
      const body = Buffer.concat(await request.toArray());
      const form = await new Response(body, {
        headers: { 'content-type': request.headers['content-type'] ?? '' },
      }).formData();
      uploaded.zip = Buffer.from(await (form.get('file') as File).arrayBuffer());
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify({ data: { id: 'zip-id' } }));
      return;
    }
    if (resource === 'files') {
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify({ data: { filename_download: files[id].name } }));
      return;
    }
    response.end(files[id].content);
  });

describe.each(['backend', 'remote'] as const)('nomes temporários no modo %s', (mode) => {
  let files: Record<string, StoredFile>;
  let uploaded: Uploaded;
  let config: IZipConfig;
  let server: Server | undefined;
  let outsideName: string;

  const outsidePath = () => join(tmpdir(), 'directus-zip-files', outsideName);

  beforeEach(async () => {
    files = {};
    uploaded = { zip: null };
    outsideName = `fora-${randomUUID()}.txt`;
    if (mode === 'backend') {
      config = createBackendConfig(files, uploaded);
      return;
    }
    server = createDirectusServer(files, uploaded);
    await new Promise<void>((done) => server?.listen(0, '127.0.0.1', done));
    const { port } = server.address() as AddressInfo;
    config = { accessToken: 'token-de-teste', baseURL: `http://127.0.0.1:${port}` };
  });

  afterEach(async () => {
    rmSync(outsidePath(), { force: true });
    await new Promise<void>((done) => (server ? server.close(() => done()) : done()));
    server = undefined;
  });

  test('mantém o arquivo dentro da pasta temporária e do zip', async () => {
    files.a = { name: `../${outsideName}`, content: 'conteúdo' };

    await directusZipFiles(['a'], 'saida.zip', 'Saída', config);

    expect(existsSync(outsidePath())).toBe(false);
    expect(extractEntries(uploaded.zip)).toEqual({ [outsideName]: 'conteúdo' });
  });

  test('não sobrescreve arquivo existente em caminho absoluto', async () => {
    files.a = { name: outsidePath(), content: 'conteúdo' };

    await directusZipFiles(['a'], 'saida.zip', 'Saída', config);

    expect(existsSync(outsidePath())).toBe(false);
    expect(extractEntries(uploaded.zip)).toEqual({
      [basename(outsidePath())]: 'conteúdo',
    });
  });

  test.each(['..', '.', '', '/', '..\\'])('usa um nome padrão para %j', async (name) => {
    files.a = { name, content: 'conteúdo' };

    await directusZipFiles(['a'], 'saida.zip', 'Saída', config);

    expect(extractEntries(uploaded.zip)).toEqual({ file: 'conteúdo' });
  });

  test('trata a barra invertida como separador', async () => {
    files.a = { name: '..\\pasta\\relatorio.pdf', content: 'conteúdo' };

    await directusZipFiles(['a'], 'saida.zip', 'Saída', config);

    expect(extractEntries(uploaded.zip)).toEqual({ 'relatorio.pdf': 'conteúdo' });
  });

  test('preserva os arquivos que têm o mesmo nome', async () => {
    files.a = { name: 'nota.pdf', content: 'primeira' };
    files.b = { name: 'NOTA.pdf', content: 'segunda' };
    files.c = { name: 'pasta/nota.pdf', content: 'terceira' };

    await directusZipFiles(['a', 'b', 'c'], 'saida.zip', 'Saída', config);

    const entries = extractEntries(uploaded.zip);
    expect(Object.keys(entries)).toHaveLength(3);
    expect(Object.values(entries).sort()).toEqual(['primeira', 'segunda', 'terceira']);
  });

  test('inclui uma vez só o arquivo pedido repetido', async () => {
    files.a = { name: 'nota.pdf', content: 'conteúdo' };

    await directusZipFiles(['a', 'a'], 'saida.zip', 'Saída', config);

    expect(extractEntries(uploaded.zip)).toEqual({ 'nota.pdf': 'conteúdo' });
  });

  test('mantém nomes comuns com espaço, acento e pontos', async () => {
    files.a = { name: 'Relatório final..v2.pdf', content: 'conteúdo' };

    await directusZipFiles(['a'], 'saida.zip', 'Saída', config);

    expect(extractEntries(uploaded.zip)).toEqual({
      'Relatório final..v2.pdf': 'conteúdo',
    });
  });

  test('mantém o zip dentro da pasta temporária', async () => {
    files.a = { name: 'nota.pdf', content: 'conteúdo' };

    await directusZipFiles(['a'], `../${outsideName}`, 'Saída', config);

    expect(existsSync(outsidePath())).toBe(false);
    expect(extractEntries(uploaded.zip)).toEqual({ 'nota.pdf': 'conteúdo' });
  });
});
