# Migrations (Solo Mapeo de Tablas Existentes)

> **REGLA DE ORO DE ARQUITECTURA SGVTI:**
> 
> Esta carpeta está reservada exclusivamente para el seguimiento y mapeo de las 9 tablas
> existentes en el esquema `sgvti` de la base de datos PostgreSQL `minpptrassi`.
> 
> **ESTÁ ESTRICTAMENTE PROHIBIDO:**
> - Ejecutar `EnsureCreated()` o `EnsureCreatedAsync()`.
> - Generar o aplicar migraciones automáticas que alteren, recreen o borren tablas o esquemas en la base de datos.
> - Ejecutar sentencias DDL (DROP, CREATE, ALTER).

