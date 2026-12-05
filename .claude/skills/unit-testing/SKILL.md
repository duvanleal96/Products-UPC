---
name: unit-testing
description: Genera tests unitarios e integración para backend y/o frontend. Lee la spec y el código implementado. Requiere spec APPROVED e implementación completa.
argument-hint: "<nombre-feature> [backend|frontend|ambos]"
---

# Unit Testing

## Definition of Done — verificar al completar

- [ ] Cobertura ≥ 80% en lógica de negocio (quality gate bloqueante)
- [ ] Tests aislados — sin conexión a DB real ni servicios externos (siempre mocks)
- [ ] Escenario feliz + errores de negocio + validaciones de entrada cubiertos
- [ ] Los cambios no rompen contratos existentes del módulo

## Prerequisito — Lee en paralelo

```
.github/specs/<feature>.spec.md        (criterios de aceptación)
código implementado en backend/ y/o frontend/
.claude/rules/testing.md               (stack: Jest + supertest / Jest + RTL)
.claude/skills/unit-testing/templates/ (plantillas TS)
```

## Output por scope

### Backend

| Archivo | Cubre |
|---------|-------|
| `backend/test/<feature>.e2e-spec.ts` | Endpoints: 200/201, 400, 401, 403, 404, 409 |
| `backend/src/<modulo>/<x>.service.spec.ts` | Lógica: happy path + errores de negocio |
| `backend/src/seed/csv-row.validator.spec.ts` | Filas problemáticas del CSV |

### Frontend → `frontend/src/__tests__/`

| Archivo | Cubre |
|---------|-------|
| `components/<Component>.test.tsx` | Render + interacciones (click, submit) |
| `hooks/use<Feature>.test.tsx` | Estado inicial + respuesta API + error handling |
| `app/<ruta>.test.tsx` | Render con AuthProvider (admin vs manager) |

## Patrones core

```ts
// Backend — AAA con @nestjs/testing y repositorio mockeado
it('should throw ConflictException when upcCode already exists', async () => {
  // GIVEN
  repo.findOne.mockResolvedValue({ id: 1, upcCode: '010433218194' });
  // WHEN
  const act = service.create(dto, adminUser);
  // THEN
  await expect(act).rejects.toBeInstanceOf(ConflictException);
});
```

```ts
// Frontend — mock service + renderHook (Jest + Testing Library)
jest.mock('@/services/products.service');
jest.mocked(getProducts).mockResolvedValue([product]);
const { result } = renderHook(() => useProducts());
await waitFor(() => expect(result.current.items).toHaveLength(1));
```

## Reglas

Ver `.claude/rules/testing.md` — AAA, aislamiento, determinismo, cobertura ≥ 80%.

## Restricciones

- Solo `*.spec.ts`, `backend/test/` o `frontend/src/__tests__/`. No modificar código fuente.
- Nunca conectar a DB real ni servicios externos — siempre mocks.
