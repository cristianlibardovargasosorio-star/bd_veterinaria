package com.vetsoft.clinic.controller;

import org.springframework.core.env.Environment;

record EmisorFiscal(String razonSocial, String nit, String direccion, String responsabilidadIva,
                    String resolucion, String prefijo, String rango, String vigencia) {
    static EmisorFiscal cargar(Environment entorno) {
        String responsabilidad = valor(entorno, "RESPONSABILIDAD_IVA");
        if (!"RESPONSABLE".equals(responsabilidad) && !"NO_RESPONSABLE".equals(responsabilidad)) {
            responsabilidad = "";
        }
        return new EmisorFiscal(valor(entorno, "RAZON_SOCIAL"), valor(entorno, "NIT"), valor(entorno, "DIRECCION"),
                responsabilidad, valor(entorno, "RESOLUCION"), valor(entorno, "PREFIJO"),
                valor(entorno, "RANGO"), valor(entorno, "VIGENCIA"));
    }

    private static String valor(Environment entorno, String clave) {
        return entorno.getProperty("VETSOFT_FISCAL_" + clave, "").trim();
    }
}
