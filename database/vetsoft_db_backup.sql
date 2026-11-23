--
-- PostgreSQL database dump
--

\restrict YLB13GHgCm7JbKgLZN4urhnydORXTWuahJMkLuXmH8jW5QRbJbSmjbrLKeVG17G

-- Dumped from database version 16.16
-- Dumped by pg_dump version 16.16

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

ALTER TABLE IF EXISTS ONLY public.vacunas DROP CONSTRAINT IF EXISTS vacunas_id_veterinario_fkey;
ALTER TABLE IF EXISTS ONLY public.vacunas DROP CONSTRAINT IF EXISTS vacunas_id_paciente_fkey;
ALTER TABLE IF EXISTS ONLY public.vacunas DROP CONSTRAINT IF EXISTS vacunas_id_lote_fkey;
ALTER TABLE IF EXISTS ONLY public.propietarios DROP CONSTRAINT IF EXISTS propietarios_id_usuario_fkey;
ALTER TABLE IF EXISTS ONLY public.pacientes DROP CONSTRAINT IF EXISTS pacientes_id_propietario_fkey;
ALTER TABLE IF EXISTS ONLY public.movimientos_inventario DROP CONSTRAINT IF EXISTS movimientos_inventario_id_usuario_responsable_fkey;
ALTER TABLE IF EXISTS ONLY public.movimientos_inventario DROP CONSTRAINT IF EXISTS movimientos_inventario_id_lote_fkey;
ALTER TABLE IF EXISTS ONLY public.lotes_inventario DROP CONSTRAINT IF EXISTS lotes_inventario_id_producto_fkey;
ALTER TABLE IF EXISTS ONLY public.historiales_clinicos DROP CONSTRAINT IF EXISTS historiales_clinicos_id_veterinario_fkey;
ALTER TABLE IF EXISTS ONLY public.historiales_clinicos DROP CONSTRAINT IF EXISTS historiales_clinicos_id_paciente_fkey;
ALTER TABLE IF EXISTS ONLY public.historiales_clinicos DROP CONSTRAINT IF EXISTS historiales_clinicos_id_cita_fkey;
ALTER TABLE IF EXISTS ONLY public.citas DROP CONSTRAINT IF EXISTS fk_citas_paciente;
ALTER TABLE IF EXISTS ONLY public.fichas_ia DROP CONSTRAINT IF EXISTS fichas_ia_id_consulta_fkey;
ALTER TABLE IF EXISTS ONLY public.facturas DROP CONSTRAINT IF EXISTS facturas_id_usuario_cajero_fkey;
ALTER TABLE IF EXISTS ONLY public.facturas DROP CONSTRAINT IF EXISTS facturas_id_cliente_fkey;
ALTER TABLE IF EXISTS ONLY public.facturas DROP CONSTRAINT IF EXISTS facturas_id_cita_fkey;
ALTER TABLE IF EXISTS ONLY public.detalles_factura DROP CONSTRAINT IF EXISTS detalles_factura_id_producto_fkey;
ALTER TABLE IF EXISTS ONLY public.detalles_factura DROP CONSTRAINT IF EXISTS detalles_factura_id_lote_fkey;
ALTER TABLE IF EXISTS ONLY public.detalles_factura DROP CONSTRAINT IF EXISTS detalles_factura_id_factura_fkey;
ALTER TABLE IF EXISTS ONLY public.citas DROP CONSTRAINT IF EXISTS citas_id_veterinario_fkey;
ALTER TABLE IF EXISTS ONLY public.auditoria_accesos DROP CONSTRAINT IF EXISTS auditoria_accesos_id_usuario_fkey;
DROP INDEX IF EXISTS public.uq_cita_vet_horario_activo;
DROP INDEX IF EXISTS public.idx_vacunas_paciente;
DROP INDEX IF EXISTS public.idx_usuarios_correo_lower;
DROP INDEX IF EXISTS public.idx_pacientes_propietario;
DROP INDEX IF EXISTS public.idx_lotes_fefo;
DROP INDEX IF EXISTS public.idx_historiales_paciente;
DROP INDEX IF EXISTS public.idx_facturas_fecha;
DROP INDEX IF EXISTS public.idx_citas_fecha;
DROP INDEX IF EXISTS public.idx_auditoria_accesos_usuario;
ALTER TABLE IF EXISTS ONLY public.vacunas DROP CONSTRAINT IF EXISTS vacunas_pkey;
ALTER TABLE IF EXISTS ONLY public.usuarios DROP CONSTRAINT IF EXISTS usuarios_pkey;
ALTER TABLE IF EXISTS ONLY public.usuarios DROP CONSTRAINT IF EXISTS usuarios_correo_key;
ALTER TABLE IF EXISTS ONLY public.propietarios DROP CONSTRAINT IF EXISTS propietarios_pkey;
ALTER TABLE IF EXISTS ONLY public.propietarios DROP CONSTRAINT IF EXISTS propietarios_id_usuario_key;
ALTER TABLE IF EXISTS ONLY public.propietarios DROP CONSTRAINT IF EXISTS propietarios_documento_identidad_key;
ALTER TABLE IF EXISTS ONLY public.productos DROP CONSTRAINT IF EXISTS productos_sku_key;
ALTER TABLE IF EXISTS ONLY public.productos DROP CONSTRAINT IF EXISTS productos_pkey;
ALTER TABLE IF EXISTS ONLY public.pacientes DROP CONSTRAINT IF EXISTS pacientes_pkey;
ALTER TABLE IF EXISTS ONLY public.pacientes DROP CONSTRAINT IF EXISTS pacientes_codigo_qr_key;
ALTER TABLE IF EXISTS ONLY public.pacientes DROP CONSTRAINT IF EXISTS pacientes_codigo_expediente_key;
ALTER TABLE IF EXISTS ONLY public.movimientos_inventario DROP CONSTRAINT IF EXISTS movimientos_inventario_pkey;
ALTER TABLE IF EXISTS ONLY public.lotes_inventario DROP CONSTRAINT IF EXISTS lotes_inventario_pkey;
ALTER TABLE IF EXISTS ONLY public.historiales_clinicos DROP CONSTRAINT IF EXISTS historiales_clinicos_pkey;
ALTER TABLE IF EXISTS ONLY public.fichas_ia DROP CONSTRAINT IF EXISTS fichas_ia_pkey;
ALTER TABLE IF EXISTS ONLY public.fichas_ia DROP CONSTRAINT IF EXISTS fichas_ia_id_consulta_key;
ALTER TABLE IF EXISTS ONLY public.facturas DROP CONSTRAINT IF EXISTS facturas_pkey;
ALTER TABLE IF EXISTS ONLY public.detalles_factura DROP CONSTRAINT IF EXISTS detalles_factura_pkey;
ALTER TABLE IF EXISTS ONLY public.citas DROP CONSTRAINT IF EXISTS citas_pkey;
ALTER TABLE IF EXISTS ONLY public.auditoria_accesos DROP CONSTRAINT IF EXISTS auditoria_accesos_pkey;
ALTER TABLE IF EXISTS public.vacunas ALTER COLUMN id_vacuna DROP DEFAULT;
ALTER TABLE IF EXISTS public.usuarios ALTER COLUMN id_usuario DROP DEFAULT;
ALTER TABLE IF EXISTS public.propietarios ALTER COLUMN id_propietario DROP DEFAULT;
ALTER TABLE IF EXISTS public.productos ALTER COLUMN id_producto DROP DEFAULT;
ALTER TABLE IF EXISTS public.pacientes ALTER COLUMN id_paciente DROP DEFAULT;
ALTER TABLE IF EXISTS public.movimientos_inventario ALTER COLUMN id_movimiento DROP DEFAULT;
ALTER TABLE IF EXISTS public.lotes_inventario ALTER COLUMN id_lote DROP DEFAULT;
ALTER TABLE IF EXISTS public.historiales_clinicos ALTER COLUMN id_historial DROP DEFAULT;
ALTER TABLE IF EXISTS public.fichas_ia ALTER COLUMN id_ficha DROP DEFAULT;
ALTER TABLE IF EXISTS public.facturas ALTER COLUMN id_factura DROP DEFAULT;
ALTER TABLE IF EXISTS public.detalles_factura ALTER COLUMN id_detalle DROP DEFAULT;
ALTER TABLE IF EXISTS public.citas ALTER COLUMN id_cita DROP DEFAULT;
ALTER TABLE IF EXISTS public.auditoria_accesos ALTER COLUMN id_auditoria DROP DEFAULT;
DROP SEQUENCE IF EXISTS public.vacunas_id_vacuna_seq;
DROP TABLE IF EXISTS public.vacunas;
DROP SEQUENCE IF EXISTS public.usuarios_id_usuario_seq;
DROP TABLE IF EXISTS public.usuarios;
DROP SEQUENCE IF EXISTS public.propietarios_id_propietario_seq;
DROP TABLE IF EXISTS public.propietarios;
DROP SEQUENCE IF EXISTS public.productos_id_producto_seq;
DROP TABLE IF EXISTS public.productos;
DROP SEQUENCE IF EXISTS public.pacientes_id_paciente_seq;
DROP TABLE IF EXISTS public.pacientes;
DROP SEQUENCE IF EXISTS public.movimientos_inventario_id_movimiento_seq;
DROP TABLE IF EXISTS public.movimientos_inventario;
DROP SEQUENCE IF EXISTS public.lotes_inventario_id_lote_seq;
DROP TABLE IF EXISTS public.lotes_inventario;
DROP SEQUENCE IF EXISTS public.historiales_clinicos_id_historial_seq;
DROP TABLE IF EXISTS public.historiales_clinicos;
DROP SEQUENCE IF EXISTS public.fichas_ia_id_ficha_seq;
DROP TABLE IF EXISTS public.fichas_ia;
DROP SEQUENCE IF EXISTS public.facturas_id_factura_seq;
DROP TABLE IF EXISTS public.facturas;
DROP SEQUENCE IF EXISTS public.detalles_factura_id_detalle_seq;
DROP TABLE IF EXISTS public.detalles_factura;
DROP SEQUENCE IF EXISTS public.citas_id_cita_seq;
DROP TABLE IF EXISTS public.citas;
DROP SEQUENCE IF EXISTS public.auditoria_accesos_id_auditoria_seq;
DROP TABLE IF EXISTS public.auditoria_accesos;
DROP EXTENSION IF EXISTS pgcrypto;
--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: auditoria_accesos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auditoria_accesos (
    id_auditoria bigint NOT NULL,
    id_usuario bigint NOT NULL,
    evento character varying(80) NOT NULL,
    fecha_evento timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: auditoria_accesos_id_auditoria_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.auditoria_accesos_id_auditoria_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: auditoria_accesos_id_auditoria_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.auditoria_accesos_id_auditoria_seq OWNED BY public.auditoria_accesos.id_auditoria;


--
-- Name: citas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.citas (
    id_cita bigint NOT NULL,
    id_paciente bigint NOT NULL,
    id_veterinario bigint NOT NULL,
    fecha_hora timestamp with time zone NOT NULL,
    tipo_cita character varying(40) NOT NULL,
    motivo_general character varying(250) NOT NULL,
    estado character varying(20) NOT NULL,
    version bigint DEFAULT 0 NOT NULL,
    CONSTRAINT citas_estado_check CHECK (((estado)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'CONFIRMADA'::character varying, 'ATENDIDA'::character varying, 'CANCELADA'::character varying])::text[])))
);


--
-- Name: citas_id_cita_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.citas_id_cita_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: citas_id_cita_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.citas_id_cita_seq OWNED BY public.citas.id_cita;


--
-- Name: detalles_factura; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.detalles_factura (
    id_detalle bigint NOT NULL,
    id_factura bigint NOT NULL,
    id_producto bigint NOT NULL,
    cantidad integer NOT NULL,
    subtotal numeric(12,2) NOT NULL,
    id_lote bigint,
    precio_unitario numeric(12,2),
    CONSTRAINT detalles_factura_cantidad_check CHECK ((cantidad > 0)),
    CONSTRAINT detalles_factura_subtotal_check CHECK ((subtotal >= (0)::numeric))
);


--
-- Name: detalles_factura_id_detalle_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.detalles_factura_id_detalle_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: detalles_factura_id_detalle_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.detalles_factura_id_detalle_seq OWNED BY public.detalles_factura.id_detalle;


--
-- Name: facturas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.facturas (
    id_factura bigint NOT NULL,
    id_cita bigint,
    total numeric(12,2) NOT NULL,
    estado character varying(20) NOT NULL,
    fecha_emision timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    version bigint DEFAULT 0 NOT NULL,
    id_cliente bigint,
    id_usuario_cajero bigint,
    CONSTRAINT facturas_estado_check CHECK (((estado)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'PAGADA'::character varying, 'ANULADA'::character varying])::text[]))),
    CONSTRAINT facturas_total_check CHECK ((total >= (0)::numeric))
);


--
-- Name: facturas_id_factura_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.facturas_id_factura_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: facturas_id_factura_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.facturas_id_factura_seq OWNED BY public.facturas.id_factura;


--
-- Name: fichas_ia; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fichas_ia (
    id_ficha bigint NOT NULL,
    id_consulta bigint NOT NULL,
    resumen_propietario text NOT NULL,
    sintesis_tecnica text NOT NULL,
    modelo_utilizado character varying(100) NOT NULL,
    fecha_generacion timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    aprobado_por_veterinario boolean DEFAULT false NOT NULL
);


--
-- Name: fichas_ia_id_ficha_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.fichas_ia_id_ficha_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: fichas_ia_id_ficha_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.fichas_ia_id_ficha_seq OWNED BY public.fichas_ia.id_ficha;


--
-- Name: historiales_clinicos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.historiales_clinicos (
    id_historial bigint NOT NULL,
    id_paciente bigint NOT NULL,
    id_veterinario bigint NOT NULL,
    id_cita bigint,
    fecha_consulta timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    motivo_consulta text NOT NULL,
    diagnostico text NOT NULL,
    tratamiento text,
    observaciones text,
    peso_registrado numeric(5,2),
    frecuencia_cardiaca integer,
    temperatura_c numeric(5,2),
    CONSTRAINT historiales_clinicos_peso_registrado_check CHECK ((peso_registrado > (0)::numeric))
);


--
-- Name: historiales_clinicos_id_historial_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.historiales_clinicos_id_historial_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: historiales_clinicos_id_historial_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.historiales_clinicos_id_historial_seq OWNED BY public.historiales_clinicos.id_historial;


--
-- Name: lotes_inventario; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lotes_inventario (
    id_lote bigint NOT NULL,
    id_producto bigint NOT NULL,
    codigo_lote character varying(50) NOT NULL,
    fecha_ingreso date NOT NULL,
    fecha_vencimiento date,
    cantidad_disponible integer NOT NULL,
    version bigint DEFAULT 0 NOT NULL,
    CONSTRAINT lotes_inventario_cantidad_disponible_check CHECK ((cantidad_disponible >= 0))
);


--
-- Name: lotes_inventario_id_lote_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lotes_inventario_id_lote_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lotes_inventario_id_lote_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lotes_inventario_id_lote_seq OWNED BY public.lotes_inventario.id_lote;


--
-- Name: movimientos_inventario; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.movimientos_inventario (
    id_movimiento bigint NOT NULL,
    id_lote bigint NOT NULL,
    tipo character varying(20) NOT NULL,
    cantidad integer NOT NULL,
    motivo character varying(180) NOT NULL,
    fecha_movimiento timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    cantidad_delta integer,
    id_usuario_responsable bigint,
    CONSTRAINT movimientos_inventario_cantidad_check CHECK ((cantidad > 0)),
    CONSTRAINT movimientos_inventario_tipo_check CHECK (((tipo)::text = ANY ((ARRAY['ENTRADA'::character varying, 'SALIDA'::character varying, 'AJUSTE'::character varying])::text[])))
);


--
-- Name: movimientos_inventario_id_movimiento_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.movimientos_inventario_id_movimiento_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: movimientos_inventario_id_movimiento_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.movimientos_inventario_id_movimiento_seq OWNED BY public.movimientos_inventario.id_movimiento;


--
-- Name: pacientes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pacientes (
    id_paciente bigint NOT NULL,
    id_propietario bigint NOT NULL,
    nombre character varying(80) NOT NULL,
    especie character varying(40) NOT NULL,
    raza character varying(60),
    sexo character varying(15),
    fecha_nacimiento date,
    peso_kg numeric(5,2),
    color character varying(40),
    codigo_qr character varying(120),
    activo boolean DEFAULT true NOT NULL,
    version integer DEFAULT 0 NOT NULL,
    codigo_expediente character varying(120),
    microchip_id character varying(60),
    fecha_registro timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pacientes_peso_kg_check CHECK ((peso_kg > (0)::numeric))
);


--
-- Name: pacientes_id_paciente_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.pacientes_id_paciente_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: pacientes_id_paciente_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.pacientes_id_paciente_seq OWNED BY public.pacientes.id_paciente;


--
-- Name: productos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.productos (
    id_producto bigint NOT NULL,
    sku character varying(40) NOT NULL,
    nombre character varying(120) NOT NULL,
    stock_minimo integer NOT NULL,
    precio_unitario numeric(12,2) NOT NULL,
    version bigint DEFAULT 0 NOT NULL,
    requiere_vencimiento boolean DEFAULT true NOT NULL,
    CONSTRAINT productos_precio_unitario_check CHECK ((precio_unitario >= (0)::numeric)),
    CONSTRAINT productos_stock_minimo_check CHECK ((stock_minimo >= 0))
);


--
-- Name: productos_id_producto_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.productos_id_producto_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: productos_id_producto_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.productos_id_producto_seq OWNED BY public.productos.id_producto;


--
-- Name: propietarios; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.propietarios (
    id_propietario bigint NOT NULL,
    id_usuario bigint,
    documento_identidad character varying(30) NOT NULL,
    telefono character varying(20) NOT NULL,
    direccion character varying(150),
    fecha_registro timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: propietarios_id_propietario_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.propietarios_id_propietario_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: propietarios_id_propietario_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.propietarios_id_propietario_seq OWNED BY public.propietarios.id_propietario;


--
-- Name: usuarios; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuarios (
    id_usuario bigint NOT NULL,
    nombre_completo character varying(150) DEFAULT ''::character varying NOT NULL,
    correo character varying(150) NOT NULL,
    contrasena character varying(60) NOT NULL,
    rol character varying(25) NOT NULL,
    activo boolean DEFAULT true NOT NULL,
    fecha_creacion timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT usuarios_rol_check CHECK (((rol)::text = ANY ((ARRAY['ADMINISTRADOR'::character varying, 'VETERINARIO'::character varying, 'RECEPCIONISTA'::character varying, 'PROPIETARIO'::character varying])::text[])))
);


--
-- Name: usuarios_id_usuario_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.usuarios_id_usuario_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: usuarios_id_usuario_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.usuarios_id_usuario_seq OWNED BY public.usuarios.id_usuario;


--
-- Name: vacunas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.vacunas (
    id_vacuna bigint NOT NULL,
    id_paciente bigint NOT NULL,
    id_lote bigint,
    id_veterinario bigint NOT NULL,
    nombre_vacuna character varying(100) NOT NULL,
    fecha_aplicacion date DEFAULT CURRENT_DATE NOT NULL,
    proxima_dosis date,
    observaciones character varying(255),
    CONSTRAINT vacunas_check CHECK ((proxima_dosis >= fecha_aplicacion))
);


--
-- Name: vacunas_id_vacuna_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.vacunas_id_vacuna_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: vacunas_id_vacuna_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.vacunas_id_vacuna_seq OWNED BY public.vacunas.id_vacuna;


--
-- Name: auditoria_accesos id_auditoria; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria_accesos ALTER COLUMN id_auditoria SET DEFAULT nextval('public.auditoria_accesos_id_auditoria_seq'::regclass);


--
-- Name: citas id_cita; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.citas ALTER COLUMN id_cita SET DEFAULT nextval('public.citas_id_cita_seq'::regclass);


--
-- Name: detalles_factura id_detalle; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.detalles_factura ALTER COLUMN id_detalle SET DEFAULT nextval('public.detalles_factura_id_detalle_seq'::regclass);


--
-- Name: facturas id_factura; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.facturas ALTER COLUMN id_factura SET DEFAULT nextval('public.facturas_id_factura_seq'::regclass);


--
-- Name: fichas_ia id_ficha; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fichas_ia ALTER COLUMN id_ficha SET DEFAULT nextval('public.fichas_ia_id_ficha_seq'::regclass);


--
-- Name: historiales_clinicos id_historial; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.historiales_clinicos ALTER COLUMN id_historial SET DEFAULT nextval('public.historiales_clinicos_id_historial_seq'::regclass);


--
-- Name: lotes_inventario id_lote; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lotes_inventario ALTER COLUMN id_lote SET DEFAULT nextval('public.lotes_inventario_id_lote_seq'::regclass);


--
-- Name: movimientos_inventario id_movimiento; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimientos_inventario ALTER COLUMN id_movimiento SET DEFAULT nextval('public.movimientos_inventario_id_movimiento_seq'::regclass);


--
-- Name: pacientes id_paciente; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pacientes ALTER COLUMN id_paciente SET DEFAULT nextval('public.pacientes_id_paciente_seq'::regclass);


--
-- Name: productos id_producto; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.productos ALTER COLUMN id_producto SET DEFAULT nextval('public.productos_id_producto_seq'::regclass);


--
-- Name: propietarios id_propietario; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.propietarios ALTER COLUMN id_propietario SET DEFAULT nextval('public.propietarios_id_propietario_seq'::regclass);


--
-- Name: usuarios id_usuario; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios ALTER COLUMN id_usuario SET DEFAULT nextval('public.usuarios_id_usuario_seq'::regclass);


--
-- Name: vacunas id_vacuna; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vacunas ALTER COLUMN id_vacuna SET DEFAULT nextval('public.vacunas_id_vacuna_seq'::regclass);


--
-- Data for Name: auditoria_accesos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.auditoria_accesos (id_auditoria, id_usuario, evento, fecha_evento) FROM stdin;
6	5	Cuenta #6: VETERINARIO activa	2026-11-23 17:21:05.223242+00
\.


--
-- Data for Name: citas; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.citas (id_cita, id_paciente, id_veterinario, fecha_hora, tipo_cita, motivo_general, estado, version) FROM stdin;
3	4	2	2026-11-22 15:00:00+00	VACUNACION	vacunacion atrasada	ATENDIDA	2
4	7	21	2026-11-12 16:30:00+00	VACUNACION	DEMO: Revisión de carné canino	ATENDIDA	0
5	8	20	2026-11-15 20:00:00+00	VACUNACION	DEMO: Revisión de carné felino	ATENDIDA	0
6	6	20	2026-11-23 14:00:00+00	CONTROL	DEMO: Seguimiento de Luna	CONFIRMADA	0
7	5	21	2026-11-08 15:00:00+00	CONTROL	DEMO: Revisión general de Bruno	ATENDIDA	0
8	7	21	2026-11-25 15:30:00+00	CONSULTA	DEMO: Próximo control de Milo	PENDIENTE	0
9	6	20	2026-11-06 14:00:00+00	CONTROL	DEMO: Control preventivo felino	ATENDIDA	0
\.


--
-- Data for Name: detalles_factura; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.detalles_factura (id_detalle, id_factura, id_producto, cantidad, subtotal, id_lote, precio_unitario) FROM stdin;
3	3	9	2	8.00	4	4.00
\.


--
-- Data for Name: facturas; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.facturas (id_factura, id_cita, total, estado, fecha_emision, version, id_cliente, id_usuario_cajero) FROM stdin;
3	9	8.00	PAGADA	2026-11-21 17:22:22.077562+00	0	5	\N
\.


--
-- Data for Name: fichas_ia; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.fichas_ia (id_ficha, id_consulta, resumen_propietario, sintesis_tecnica, modelo_utilizado, fecha_generacion, aprobado_por_veterinario) FROM stdin;
1	7	Bruno asistió a una revisión programada. Se registró su peso y el motivo de la visita. Este resumen pertenece a un caso ficticio.	Caso de demostración. Revisión de condición corporal registrada. Motivo: DEMO: Revisión general de Bruno. Sin prescripción clínica.	Datos de demostración VetSoft	2026-11-08 15:00:00+00	f
2	6	Luna asistió a una revisión programada. Se registró su peso y el motivo de la visita. Este resumen pertenece a un caso ficticio.	Caso de demostración. Evaluación preventiva registrada. Motivo: DEMO: Control preventivo felino. Sin prescripción clínica.	Datos de demostración VetSoft	2026-11-06 14:00:00+00	f
3	5	Milo asistió a una revisión programada. Se registró su peso y el motivo de la visita. Este resumen pertenece a un caso ficticio.	Caso de demostración. Control preventivo canino registrado. Motivo: DEMO: Revisión de carné canino. Sin prescripción clínica.	Datos de demostración VetSoft	2026-11-12 16:30:00+00	f
4	4	Nala asistió a una revisión programada. Se registró su peso y el motivo de la visita. Este resumen pertenece a un caso ficticio.	Caso de demostración. Control preventivo felino registrado. Motivo: DEMO: Revisión de carné felino. Sin prescripción clínica.	Datos de demostración VetSoft	2026-11-15 20:00:00+00	f
\.


--
-- Data for Name: historiales_clinicos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.historiales_clinicos (id_historial, id_paciente, id_veterinario, id_cita, fecha_consulta, motivo_consulta, diagnostico, tratamiento, observaciones, peso_registrado, frecuencia_cardiaca, temperatura_c) FROM stdin;
3	4	2	3	2026-11-21 17:17:38.271989+00	vacunacion atrasada	r	er	er	1.00	95	38.80
4	8	20	5	2026-11-15 20:00:00+00	DEMO: Revisión de carné felino	Control preventivo felino registrado	Registro ficticio sin prescripción	Historia clínica de demostración	3.70	\N	\N
5	7	21	4	2026-11-12 16:30:00+00	DEMO: Revisión de carné canino	Control preventivo canino registrado	Registro ficticio sin prescripción	Historia clínica de demostración	12.40	\N	\N
6	6	20	9	2026-11-06 14:00:00+00	DEMO: Control preventivo felino	Evaluación preventiva registrada	Registro ficticio sin prescripción	Historia clínica de demostración	4.30	\N	\N
7	5	21	7	2026-11-08 15:00:00+00	DEMO: Revisión general de Bruno	Revisión de condición corporal registrada	Registro ficticio sin prescripción	Historia clínica de demostración	31.20	\N	\N
\.


--
-- Data for Name: lotes_inventario; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.lotes_inventario (id_lote, id_producto, codigo_lote, fecha_ingreso, fecha_vencimiento, cantidad_disponible, version) FROM stdin;
3	3	DEMO-AR-01	2026-10-07	2027-03-21	2	0
5	6	DEMO-AP-01	2026-10-07	2027-05-20	3	0
6	5	DEMO-FL-01	2026-10-07	2026-11-25	2	0
7	7	DEMO-AT-01	2026-10-07	2027-04-20	20	0
8	4	DEMO-CN-01	2026-10-07	2027-07-19	14	0
9	8	DEMO-SS-01	2026-10-07	2026-11-18	7	0
4	9	DEMO-GA-01	2026-10-07	\N	26	1
\.


--
-- Data for Name: movimientos_inventario; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.movimientos_inventario (id_movimiento, id_lote, tipo, cantidad, motivo, fecha_movimiento, cantidad_delta, id_usuario_responsable) FROM stdin;
7	3	ENTRADA	2	Apertura de inventario de demostración	2026-11-21 17:22:22.077562+00	2	\N
8	4	ENTRADA	28	Apertura de inventario de demostración	2026-11-21 17:22:22.077562+00	28	\N
9	5	ENTRADA	3	Apertura de inventario de demostración	2026-11-21 17:22:22.077562+00	3	\N
10	6	ENTRADA	2	Apertura de inventario de demostración	2026-11-21 17:22:22.077562+00	2	\N
11	7	ENTRADA	20	Apertura de inventario de demostración	2026-11-21 17:22:22.077562+00	20	\N
12	8	ENTRADA	14	Apertura de inventario de demostración	2026-11-21 17:22:22.077562+00	14	\N
13	9	ENTRADA	7	Apertura de inventario de demostración	2026-11-21 17:22:22.077562+00	7	\N
14	4	SALIDA	2	Venta de demostración VetSoft	2026-11-21 17:22:22.077562+00	-2	\N
\.


--
-- Data for Name: pacientes; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pacientes (id_paciente, id_propietario, nombre, especie, raza, sexo, fecha_nacimiento, peso_kg, color, codigo_qr, activo, version, codigo_expediente, microchip_id, fecha_registro) FROM stdin;
1	1	Max	Canino	Golden Retriever	Macho	2023-05-12	28.50	Dorado	VETSOFT-QR-MAX-001	t	0	\N	\N	2026-11-21 16:49:52.307442+00
4	4	roky	Canino	pincher	MACHO	2024-01-01	1.00	\N	\N	t	0	EXP-A3E86A68-D7FA-4B08-A0AB-BCBC87C42CC8	\N	2026-11-21 17:15:56.192823+00
5	5	Bruno	Canino	Labrador	MACHO	2021-08-21	31.20	Chocolate	QR-DEMO-PAC-02	t	0	DEMO-PAC-02	\N	2026-11-21 17:22:22.077562+00
6	5	Luna	Felino	Criollo	HEMBRA	2022-04-10	4.30	Tricolor	QR-DEMO-PAC-01	t	0	DEMO-PAC-01	\N	2026-11-21 17:22:22.077562+00
7	6	Milo	Canino	Beagle	MACHO	2023-01-18	12.40	Tricolor	QR-DEMO-PAC-03	t	0	DEMO-PAC-03	\N	2026-11-21 17:22:22.077562+00
8	7	Nala	Felino	Siamés	HEMBRA	2024-02-12	3.70	Crema	QR-DEMO-PAC-04	t	0	DEMO-PAC-04	\N	2026-11-21 17:22:22.077562+00
\.


--
-- Data for Name: productos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.productos (id_producto, sku, nombre, stock_minimo, precio_unitario, version, requiere_vencimiento) FROM stdin;
3	DEMO-VAC-AR	Vacuna antirrábica	5	12.00	0	t
4	DEMO-VAC-CN	Vacuna múltiple canina	6	20.00	0	t
5	DEMO-VAC-FL	Vacuna triple felina	5	18.00	0	t
6	DEMO-MED-01	Antiparasitario veterinario	10	8.50	0	t
7	DEMO-MED-02	Antiséptico tópico veterinario	6	7.00	0	t
8	DEMO-MED-03	Solución salina estéril	5	5.00	0	t
9	DEMO-INS-01	Gasas estériles	5	4.00	0	f
\.


--
-- Data for Name: propietarios; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.propietarios (id_propietario, id_usuario, documento_identidad, telefono, direccion, fecha_registro) FROM stdin;
1	3	1075284910	3104567890	Calle 15 # 8-45, Neiva	2026-11-21 15:13:39.719908+00
4	6	1138274839	3174259870	calle 3 # 7-21	2026-11-21 17:15:56.192823+00
5	22	DEMO-TUTOR-01	0000000001	\N	2026-11-21 17:22:22.077562+00
6	23	DEMO-TUTOR-02	0000000002	\N	2026-11-21 17:22:22.077562+00
7	24	DEMO-TUTOR-03	0000000003	\N	2026-11-21 17:22:22.077562+00
\.


--
-- Data for Name: usuarios; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.usuarios (id_usuario, nombre_completo, correo, contrasena, rol, activo, fecha_creacion) FROM stdin;
1	Administrador Principal	admin@vetsoft.com	$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW	ADMINISTRADOR	t	2026-11-20 23:02:47.475727+00
2	Dr. Camilo Andrés	camilo.vet@vetsoft.com	$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW	VETERINARIO	t	2026-11-20 23:02:47.475727+00
3	Carlos Mendoza	carlos.mendoza@vetsoft.com	$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW	PROPIETARIO	t	2026-11-20 23:02:47.475727+00
5	Cristian libardo Vargas osorio	cristianlibardovargasosorio@gmail.com	$2a$12$nl/OWe9xvCmtXCEaJ7UhGe1f.r64SsEtWfGtZTAdTssQsM.BhosTe	ADMINISTRADOR	t	2026-11-21 16:21:48.050296+00
20	Dra. Laura Beltrán	laura.beltran@demo.vetsoft.test	$2a$12$8Iqk0Vad05JULmFBat5PQOUx04G4KqBdh1vG3OHYTlkHn.Qp1TQaq	VETERINARIO	t	2026-11-21 17:22:22.077562+00
21	Dr. Mateo Ríos	mateo.rios@demo.vetsoft.test	$2a$12$SApnC4spdpQtKyTz9BI1AuVa6ibsZ2i3PAjMo0eKEYNuZCfPXZxBK	VETERINARIO	t	2026-11-21 17:22:22.077562+00
22	Valentina Torres	valentina.torres@demo.vetsoft.test	$2a$12$YTnI4zgfNGdVTpSXcBikz.oOEwhkDVhCBzUOaiYcreuOj2Ra.gEnW	PROPIETARIO	t	2026-11-21 17:22:22.077562+00
23	Daniel Pardo	daniel.pardo@demo.vetsoft.test	$2a$12$xsBg9qh.7D/hSUcIA3OUPOSPAxM/Vxy2W1RXc5UizhRaFbOgkF4bO	PROPIETARIO	t	2026-11-21 17:22:22.077562+00
24	Sofía Ruiz	sofia.ruiz@demo.vetsoft.test	$2a$12$hAmjJ2wBtBJ0rtvNQM3NlOaDnjV4xzYCsPUr4RkdaBphH546fupvq	PROPIETARIO	t	2026-11-21 17:22:22.077562+00
6	Luz Sánchez	elianasanchez6662008@gmail.com	$2a$12$tAfC5tDwx4h6XmFFIjojj.jla.rDrrW9IPRsZz8OO1.Ya5GcGDUkK	VETERINARIO	t	2026-11-21 16:30:46.60848+00
\.


--
-- Data for Name: vacunas; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.vacunas (id_vacuna, id_paciente, id_lote, id_veterinario, nombre_vacuna, fecha_aplicacion, proxima_dosis, observaciones) FROM stdin;
3	5	3	21	Vacuna antirrábica	2026-11-08	2027-11-08	Aplicación ficticia para mostrar el carné
4	8	6	20	Vacuna triple felina	2026-11-15	2027-11-15	Aplicación ficticia para mostrar el carné
5	6	6	20	Vacuna triple felina	2026-11-06	2027-11-06	Aplicación ficticia para mostrar el carné
6	7	8	21	Vacuna múltiple canina	2026-11-12	2027-11-12	Aplicación ficticia para mostrar el carné
\.


--
-- Name: auditoria_accesos_id_auditoria_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.auditoria_accesos_id_auditoria_seq', 6, true);


--
-- Name: citas_id_cita_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.citas_id_cita_seq', 9, true);


--
-- Name: detalles_factura_id_detalle_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.detalles_factura_id_detalle_seq', 3, true);


--
-- Name: facturas_id_factura_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.facturas_id_factura_seq', 3, true);


--
-- Name: fichas_ia_id_ficha_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.fichas_ia_id_ficha_seq', 4, true);


--
-- Name: historiales_clinicos_id_historial_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.historiales_clinicos_id_historial_seq', 7, true);


--
-- Name: lotes_inventario_id_lote_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.lotes_inventario_id_lote_seq', 9, true);


--
-- Name: movimientos_inventario_id_movimiento_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.movimientos_inventario_id_movimiento_seq', 14, true);


--
-- Name: pacientes_id_paciente_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pacientes_id_paciente_seq', 8, true);


--
-- Name: productos_id_producto_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.productos_id_producto_seq', 9, true);


--
-- Name: propietarios_id_propietario_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.propietarios_id_propietario_seq', 7, true);


--
-- Name: usuarios_id_usuario_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.usuarios_id_usuario_seq', 24, true);


--
-- Name: vacunas_id_vacuna_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.vacunas_id_vacuna_seq', 6, true);


--
-- Name: auditoria_accesos auditoria_accesos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria_accesos
    ADD CONSTRAINT auditoria_accesos_pkey PRIMARY KEY (id_auditoria);


--
-- Name: citas citas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.citas
    ADD CONSTRAINT citas_pkey PRIMARY KEY (id_cita);


--
-- Name: detalles_factura detalles_factura_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.detalles_factura
    ADD CONSTRAINT detalles_factura_pkey PRIMARY KEY (id_detalle);


--
-- Name: facturas facturas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.facturas
    ADD CONSTRAINT facturas_pkey PRIMARY KEY (id_factura);


--
-- Name: fichas_ia fichas_ia_id_consulta_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fichas_ia
    ADD CONSTRAINT fichas_ia_id_consulta_key UNIQUE (id_consulta);


--
-- Name: fichas_ia fichas_ia_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fichas_ia
    ADD CONSTRAINT fichas_ia_pkey PRIMARY KEY (id_ficha);


--
-- Name: historiales_clinicos historiales_clinicos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.historiales_clinicos
    ADD CONSTRAINT historiales_clinicos_pkey PRIMARY KEY (id_historial);


--
-- Name: lotes_inventario lotes_inventario_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lotes_inventario
    ADD CONSTRAINT lotes_inventario_pkey PRIMARY KEY (id_lote);


--
-- Name: movimientos_inventario movimientos_inventario_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimientos_inventario
    ADD CONSTRAINT movimientos_inventario_pkey PRIMARY KEY (id_movimiento);


--
-- Name: pacientes pacientes_codigo_expediente_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pacientes
    ADD CONSTRAINT pacientes_codigo_expediente_key UNIQUE (codigo_expediente);


--
-- Name: pacientes pacientes_codigo_qr_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pacientes
    ADD CONSTRAINT pacientes_codigo_qr_key UNIQUE (codigo_qr);


--
-- Name: pacientes pacientes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pacientes
    ADD CONSTRAINT pacientes_pkey PRIMARY KEY (id_paciente);


--
-- Name: productos productos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.productos
    ADD CONSTRAINT productos_pkey PRIMARY KEY (id_producto);


--
-- Name: productos productos_sku_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.productos
    ADD CONSTRAINT productos_sku_key UNIQUE (sku);


--
-- Name: propietarios propietarios_documento_identidad_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.propietarios
    ADD CONSTRAINT propietarios_documento_identidad_key UNIQUE (documento_identidad);


--
-- Name: propietarios propietarios_id_usuario_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.propietarios
    ADD CONSTRAINT propietarios_id_usuario_key UNIQUE (id_usuario);


--
-- Name: propietarios propietarios_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.propietarios
    ADD CONSTRAINT propietarios_pkey PRIMARY KEY (id_propietario);


--
-- Name: usuarios usuarios_correo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_correo_key UNIQUE (correo);


--
-- Name: usuarios usuarios_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_pkey PRIMARY KEY (id_usuario);


--
-- Name: vacunas vacunas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vacunas
    ADD CONSTRAINT vacunas_pkey PRIMARY KEY (id_vacuna);


--
-- Name: idx_auditoria_accesos_usuario; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auditoria_accesos_usuario ON public.auditoria_accesos USING btree (id_usuario);


--
-- Name: idx_citas_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_citas_fecha ON public.citas USING btree (fecha_hora, estado);


--
-- Name: idx_facturas_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_facturas_fecha ON public.facturas USING btree (fecha_emision DESC, estado);


--
-- Name: idx_historiales_paciente; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_historiales_paciente ON public.historiales_clinicos USING btree (id_paciente);


--
-- Name: idx_lotes_fefo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lotes_fefo ON public.lotes_inventario USING btree (id_producto, fecha_vencimiento, fecha_ingreso) WHERE (cantidad_disponible > 0);


--
-- Name: idx_pacientes_propietario; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pacientes_propietario ON public.pacientes USING btree (id_propietario);


--
-- Name: idx_usuarios_correo_lower; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_usuarios_correo_lower ON public.usuarios USING btree (lower((correo)::text));


--
-- Name: idx_vacunas_paciente; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_vacunas_paciente ON public.vacunas USING btree (id_paciente);


--
-- Name: uq_cita_vet_horario_activo; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_cita_vet_horario_activo ON public.citas USING btree (id_veterinario, fecha_hora) WHERE ((estado)::text <> 'CANCELADA'::text);


--
-- Name: auditoria_accesos auditoria_accesos_id_usuario_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria_accesos
    ADD CONSTRAINT auditoria_accesos_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES public.usuarios(id_usuario) ON DELETE CASCADE;


--
-- Name: citas citas_id_veterinario_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.citas
    ADD CONSTRAINT citas_id_veterinario_fkey FOREIGN KEY (id_veterinario) REFERENCES public.usuarios(id_usuario);


--
-- Name: detalles_factura detalles_factura_id_factura_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.detalles_factura
    ADD CONSTRAINT detalles_factura_id_factura_fkey FOREIGN KEY (id_factura) REFERENCES public.facturas(id_factura) ON DELETE CASCADE;


--
-- Name: detalles_factura detalles_factura_id_lote_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.detalles_factura
    ADD CONSTRAINT detalles_factura_id_lote_fkey FOREIGN KEY (id_lote) REFERENCES public.lotes_inventario(id_lote);


--
-- Name: detalles_factura detalles_factura_id_producto_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.detalles_factura
    ADD CONSTRAINT detalles_factura_id_producto_fkey FOREIGN KEY (id_producto) REFERENCES public.productos(id_producto);


--
-- Name: facturas facturas_id_cita_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.facturas
    ADD CONSTRAINT facturas_id_cita_fkey FOREIGN KEY (id_cita) REFERENCES public.citas(id_cita);


--
-- Name: facturas facturas_id_cliente_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.facturas
    ADD CONSTRAINT facturas_id_cliente_fkey FOREIGN KEY (id_cliente) REFERENCES public.propietarios(id_propietario);


--
-- Name: facturas facturas_id_usuario_cajero_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.facturas
    ADD CONSTRAINT facturas_id_usuario_cajero_fkey FOREIGN KEY (id_usuario_cajero) REFERENCES public.usuarios(id_usuario);


--
-- Name: fichas_ia fichas_ia_id_consulta_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fichas_ia
    ADD CONSTRAINT fichas_ia_id_consulta_fkey FOREIGN KEY (id_consulta) REFERENCES public.historiales_clinicos(id_historial);


--
-- Name: citas fk_citas_paciente; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.citas
    ADD CONSTRAINT fk_citas_paciente FOREIGN KEY (id_paciente) REFERENCES public.pacientes(id_paciente);


--
-- Name: historiales_clinicos historiales_clinicos_id_cita_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.historiales_clinicos
    ADD CONSTRAINT historiales_clinicos_id_cita_fkey FOREIGN KEY (id_cita) REFERENCES public.citas(id_cita);


--
-- Name: historiales_clinicos historiales_clinicos_id_paciente_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.historiales_clinicos
    ADD CONSTRAINT historiales_clinicos_id_paciente_fkey FOREIGN KEY (id_paciente) REFERENCES public.pacientes(id_paciente);


--
-- Name: historiales_clinicos historiales_clinicos_id_veterinario_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.historiales_clinicos
    ADD CONSTRAINT historiales_clinicos_id_veterinario_fkey FOREIGN KEY (id_veterinario) REFERENCES public.usuarios(id_usuario);


--
-- Name: lotes_inventario lotes_inventario_id_producto_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lotes_inventario
    ADD CONSTRAINT lotes_inventario_id_producto_fkey FOREIGN KEY (id_producto) REFERENCES public.productos(id_producto);


--
-- Name: movimientos_inventario movimientos_inventario_id_lote_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimientos_inventario
    ADD CONSTRAINT movimientos_inventario_id_lote_fkey FOREIGN KEY (id_lote) REFERENCES public.lotes_inventario(id_lote);


--
-- Name: movimientos_inventario movimientos_inventario_id_usuario_responsable_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.movimientos_inventario
    ADD CONSTRAINT movimientos_inventario_id_usuario_responsable_fkey FOREIGN KEY (id_usuario_responsable) REFERENCES public.usuarios(id_usuario);


--
-- Name: pacientes pacientes_id_propietario_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pacientes
    ADD CONSTRAINT pacientes_id_propietario_fkey FOREIGN KEY (id_propietario) REFERENCES public.propietarios(id_propietario);


--
-- Name: propietarios propietarios_id_usuario_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.propietarios
    ADD CONSTRAINT propietarios_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES public.usuarios(id_usuario);


--
-- Name: vacunas vacunas_id_lote_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vacunas
    ADD CONSTRAINT vacunas_id_lote_fkey FOREIGN KEY (id_lote) REFERENCES public.lotes_inventario(id_lote);


--
-- Name: vacunas vacunas_id_paciente_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vacunas
    ADD CONSTRAINT vacunas_id_paciente_fkey FOREIGN KEY (id_paciente) REFERENCES public.pacientes(id_paciente);


--
-- Name: vacunas vacunas_id_veterinario_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vacunas
    ADD CONSTRAINT vacunas_id_veterinario_fkey FOREIGN KEY (id_veterinario) REFERENCES public.usuarios(id_usuario);


--
-- PostgreSQL database dump complete
--

\unrestrict YLB13GHgCm7JbKgLZN4urhnydORXTWuahJMkLuXmH8jW5QRbJbSmjbrLKeVG17G

