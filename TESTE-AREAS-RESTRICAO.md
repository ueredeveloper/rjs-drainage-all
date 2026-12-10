# Teste local: áreas de restrição de outorga

Guia para testar, na máquina local, a camada **Áreas de Restrição** e o alerta de coordenada em área de restrição, antes de publicar.

> ⚠️ **Antes do push deste projeto, desfaça a troca de URL descrita na seção [Antes do push](#antes-do-push).**
> Enquanto ela não for desfeita, o front publicado tentaria falar com `localhost:3000` e a camada e o alerta não funcionariam para ninguém.
>
> ⚠️ **Antes do push do backend (`njs-drainage`), religue a autenticação**, como descrito em [Antes do push do backend](#antes-do-push-do-backend).

---

## O que está sendo testado

| Item | Onde |
|---|---|
| Camada **Áreas de Restrição**: 34 círculos de 300 m; o clique mostra os dados da área | `src/new-design/LayerPanel.js` (grupo "Restrições") |
| Alerta vermelho piscando abaixo das abas quando a coordenada cai numa área. Só informa, não bloqueia buscas nem cálculos | `src/new-design/components/RestrictionAreaAlert.js` e `src/new-design/NewDesign.js` |
| Chamadas ao backend | `src/services/restriction-areas/index.js` |

Endpoints do backend (`njs-drainage`):

- `GET /restriction-areas/list-all`: lista as áreas, usado pela camada.
- `GET /restriction-areas/find-by-point?latitude=&longitude=`: verifica uma coordenada, usado pelo alerta.

---

## A troca temporária de URL

No repositório, o serviço `src/services/restriction-areas/index.js` aponta para o backend do Azure. Para testar contra o backend local, troque **só esse serviço** temporariamente:

```js
const url = 'http://localhost:3000';
//const url = 'https://app-sis-out-srh-backend-01-h3hkbcf5f8dubbdy.brazilsouth-01.azurewebsites.net';
```

Todos os outros serviços continuam usando o backend do Azure. Por isso, o login e as outras buscas funcionam normalmente durante o teste.

---

## Preparação

### 1. Banco de dados (uma vez só)

No pgAdmin, rode na ordem, se ainda não tiver rodado:

1. `njs-drainage/postgres/tables/area-restricao - create tables.sql`
2. `njs-drainage/postgres/tables/area-restricao - insert data.sql`
3. `njs-drainage/postgres/functions/area-restricao - functions.sql`

Conferência:

```sql
SELECT count(*) FROM area_restricao;                                  -- 34
SELECT find_restriction_areas_by_point(-47.954376, -15.851426);       -- 2 áreas
```

### 2. Backend local na porta 3000

Na pasta `njs-drainage`:

```bash
node index.js
```

O backend sobe na porta 3000, porque o `.env` não define `PORT`.

**A autenticação está desligada para o teste.** O `.env` local do backend tem `DISABLE_AUTH=true`, e o `index.js` só aplica o `authMiddleware` quando essa variável não está ligada. Ao subir, o console mostra:

```
⚠️  AUTENTICAÇÃO DESLIGADA (DISABLE_AUTH=true). Apenas para teste local.
```

Com isso, os endpoints respondem sem token. Para religar a autenticação durante o teste, basta tirar a linha `DISABLE_AUTH=true` do `.env` e reiniciar o backend.

### 3. Front em outra porta

O backend já ocupa a porta 3000, então o front precisa de outra porta. O CORS do backend só aceita, em local, a origem `http://localhost:3003`. Por isso, rode o front na 3003.

PowerShell, na pasta `rjs-drainage-all`:

```powershell
$env:PORT=3003; npm start
```

> Se o mapa não carregar, libere `http://localhost:3003/*` na chave do Google Maps, como descrito em `EDICOES-LOCALHOST-3000.md`. Remova a liberação depois do teste.

### 4. Login

Faça login normalmente no front. A verificação de área de restrição só roda com sessão ativa.

---

## Roteiro de teste no front

### Camada

1. Abra o painel de camadas e ligue **Restrições → Áreas de Restrição**.
   - [ ] Aparecem **34 círculos vermelhos** no DF.
2. Clique num círculo.
   - [ ] O popup mostra: Processo, Tipo de restrição, Atividade restrita, Contaminante, Órgão notificador, Data da notificação (dd/mm/aaaa), Raio (m), Latitude e Longitude.
   - [ ] O processo `00391-00012179/2025-11` mostra Contaminante = "Não se aplica".
3. Desligue e ligue a camada de novo.
   - [ ] Os círculos somem e voltam sem duplicar.

### Alerta em cada aba

Use estas coordenadas:

| Coordenada (lat, lng) | Esperado |
|---|---|
| `-15.851426, -47.954376` | Alerta "Área de restrição · 2 áreas" |
| `-15.804477, -48.070864` | Alerta "Área de restrição · 2 áreas" (dois processos no mesmo centro) |
| `-15.853, -47.954376` | Alerta com 1 área, a cerca de 175 m do centro |
| `-15.7942, -47.8825` | Sem alerta |

Para cada aba, confira:

- [ ] **Geral:** buscador de coordenadas, "Buscar". O alerta aparece e a busca por raio acontece normalmente.
- [ ] **Geral:** conversor de coordenadas. O alerta aparece ao aplicar a coordenada.
- [ ] **Subterrânea:** "Buscar" com cada tipo de poço (manual, tubular raso, tubular profundo). O alerta aparece e o subsistema é encontrado normalmente.
- [ ] **Subterrânea:** seleção de usuário ou interferência no diálogo. O alerta aparece se a interferência estiver numa área.
- [ ] **Superficial:** "Buscar". O alerta aparece e as ottobacias e os cálculos aparecem normalmente.
- [ ] **Barragem:** "Buscar" e "Calcular". O alerta aparece e o cálculo do reservatório acontece normalmente.
- [ ] **Mapa:** clique para escolher uma coordenada e arraste o marcador. O alerta aparece ou some conforme a nova posição.

Comportamento geral:

- [ ] O alerta pisca em vermelho e fica visível ao trocar de aba.
- [ ] Ao passar o mouse sobre o alerta, aparecem os detalhes de cada área: processo, tipo, atividade, contaminante, órgão e distância.
- [ ] Ao mudar para uma coordenada fora das áreas, o alerta some.
- [ ] Nenhuma busca ou cálculo fica bloqueado por causa do alerta.
- [ ] Com o backend local desligado, as abas continuam funcionando. Só o alerta e a camada deixam de aparecer, com um aviso no console.

---

## Teste direto da API (Postman)

URL base: `http://localhost:3000`.

1. **Login:** não é necessário enquanto `DISABLE_AUTH=true`. Com a autenticação ligada, faça
   `POST /colaboradores/login`, com body JSON `{ "email": "...", "password": "..." }`,
   e use **Authorization → Bearer Token** com o `token` da resposta.

2. **Listar áreas:**
   `GET http://localhost:3000/restriction-areas/list-all`
   → array com **34** áreas.

3. **Verificar coordenada:**

| URL | Esperado |
|---|---|
| `http://localhost:3000/restriction-areas/find-by-point?latitude=-15.851426&longitude=-47.954376` | `restrita: true`, 2 áreas (distâncias 0 e 195,9) |
| `http://localhost:3000/restriction-areas/find-by-point?latitude=-15.804477&longitude=-48.070864` | `restrita: true`, 2 áreas com distância 0 |
| `http://localhost:3000/restriction-areas/find-by-point?latitude=-15.853&longitude=-47.954376` | `restrita: true`, cerca de 175 m |
| `http://localhost:3000/restriction-areas/find-by-point?latitude=-15.7942&longitude=-47.8825` | `{ "restrita": false, "areas": [] }` |
| `http://localhost:3000/restriction-areas/find-by-point?latitude=abc&longitude=-47.95` | status 400 |
| Qualquer uma acima, sem token | status 401 só com a autenticação ligada. Com `DISABLE_AUTH=true`, responde normalmente |

---

## Antes do push do backend

> ⚠️ **Obrigatório antes do `git push` do `njs-drainage`.** Todo push na `main` publica automaticamente no Azure.

1. **Religue a autenticação** no `njs-drainage/index.js`. Troque o bloco abaixo:

   ```js
   // ⚠️ TESTE LOCAL: ...
   if (process.env.DISABLE_AUTH === 'true') {
     console.warn('⚠️  AUTENTICAÇÃO DESLIGADA (DISABLE_AUTH=true). Apenas para teste local.');
   } else {
     app.use(authMiddleware);
   }
   ```

   pela linha original:

   ```js
   app.use(authMiddleware);
   ```

2. **Tire do `.env` local** as linhas `# TESTE LOCAL: ...` e `DISABLE_AUTH=true`.
3. **Volte o CORS ao padrão** no `njs-drainage/index.js`. Remova `'http://localhost:3001'` e o comentário "⚠️ TESTE LOCAL", deixando:

   ```js
   origin: ['http://localhost:3003','https://app-sis-out-srh-front-01-htd0hnf6fce0cdem.brazilsouth-01.azurewebsites.net'],
   ```
4. Reinicie o backend e confira que uma chamada sem token responde **401**:
   `GET http://localhost:3000/restriction-areas/list-all` → `{"error":"Token não informado"}`.
5. Confirme que as funções SQL estão no banco de produção.

### Checklist do backend

- [ ] Bloco `if (process.env.DISABLE_AUTH ...)` removido do `index.js`; `app.use(authMiddleware);` de volta
- [ ] `DISABLE_AUTH` removido do `.env`
- [ ] CORS no padrão: sem `localhost:3001`, só `localhost:3003` e a URL do front no Azure
- [ ] Chamada sem token responde 401
- [ ] `git push` do backend
- [ ] Só depois disso, push do front (seção abaixo)

> O `.env` não vai para o git. Por isso, mesmo que o passo 1 fosse esquecido, a produção continuaria com autenticação, porque o Azure não tem `DISABLE_AUTH`. O código, mesmo assim, deve voltar ao original.

---

## Antes do push

> ⚠️ **Obrigatório antes do `git push` deste front.**

1. **Publique primeiro o backend** (`njs-drainage`) com os endpoints `/restriction-areas`, e confirme que as funções SQL estão no banco de produção. Se o front for publicado antes, a camada e o alerta vão falhar.
2. **Volte a URL do serviço para o Azure** em `src/services/restriction-areas/index.js`:

   ```js
   //const url = 'http://localhost:3000';
   const url = 'https://app-sis-out-srh-backend-01-h3hkbcf5f8dubbdy.brazilsouth-01.azurewebsites.net';
   ```

   Apague também o comentário "⚠️ TESTE LOCAL" acima dela.
3. Confira que nenhum serviço ficou apontando para o localhost. O comando abaixo não deve listar nenhuma linha ativa, só linhas comentadas com `//`:

   ```bash
   grep -rn "localhost" src/services
   ```

4. Se liberou `localhost:3003` na chave do Google Maps, remova a liberação.
5. Registre as alterações em `revisions.md`.

### Checklist

- [ ] Backend publicado com `/restriction-areas` e funções SQL no banco de produção
- [ ] `src/services/restriction-areas/index.js` apontando para o Azure
- [ ] `grep -rn "localhost" src/services` sem linhas ativas
- [ ] Liberação de localhost removida da chave do Google Maps
- [ ] `revisions.md` atualizado
- [ ] `git push`
