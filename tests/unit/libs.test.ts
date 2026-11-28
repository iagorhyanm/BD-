import { describe, expect, it } from "vitest";
import { normalizarTelefone, mascararTelefone, formatarTelefone, linkWhatsApp } from "@/lib/telefone";
import { calcularIdade, localParaUtc, fmt, utcParaInput } from "@/lib/tempo";
import { validarLinkVideo, idYoutube } from "@/lib/video-link";
import { gerarCsv } from "@/lib/csv";
import { detectarTipo } from "@/server/arquivos/armazenamento";
import { gerarSenhaProvisoria, validarForcaSenha } from "@/server/auth/senha";

describe("telefone", () => {
  it("normaliza com e sem 55", () => {
    expect(normalizarTelefone("(94) 99123-4567")).toBe("94991234567");
    expect(normalizarTelefone("+55 94 99123-4567")).toBe("94991234567");
    expect(normalizarTelefone("123")).toBeNull();
  });
  it("máscara e link", () => {
    expect(mascararTelefone("94991234567")).toBe("(94) 99123-4567");
    expect(formatarTelefone("9432221111")).toBe("(94) 3222-1111");
    expect(linkWhatsApp("94991234567", "oi")).toBe("https://wa.me/5594991234567?text=oi");
  });
});

describe("tempo (America/Belem, UTC-3)", () => {
  it("converte hora local para UTC e volta", () => {
    const d = localParaUtc("2027-03-06T15:00");
    expect(d.toISOString()).toBe("2027-03-06T18:00:00.000Z");
    expect(utcParaInput(d)).toBe("2027-03-06T15:00");
    expect(fmt(d, "HH:mm")).toBe("15:00");
  });
  it("calcula idade", () => {
    const ref = new Date("2027-01-10T12:00:00Z");
    expect(calcularIdade("2009-01-10", ref)).toBe(18);
    expect(calcularIdade("2009-01-11", ref)).toBe(17);
  });
});

describe("link de vídeo", () => {
  it("aceita só YouTube, Drive e Instagram", () => {
    expect(validarLinkVideo("youtu.be/abc")).toBe("https://youtu.be/abc");
    expect(validarLinkVideo("https://drive.google.com/file/d/x/view")).toBeTruthy();
    expect(validarLinkVideo("https://www.instagram.com/reel/x")).toBeTruthy();
    expect(validarLinkVideo("https://evil.com/youtube.com")).toBeNull();
    expect(validarLinkVideo("javascript:alert(1)")).toBeNull();
    expect(idYoutube("https://www.youtube.com/shorts/abc_123")).toBe("abc_123");
  });
});

describe("arquivos", () => {
  it("detecta o tipo real pela assinatura", () => {
    expect(detectarTipo(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))?.mime).toBe("image/jpeg");
    expect(detectarTipo(Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from("ftypqt  ")]))?.tipo).toBe("video");
    expect(detectarTipo(Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from("ftypheic")]))?.tipo).toBe("foto");
    expect(detectarTipo(Buffer.from("<script>alert(1)</script>"))).toBeNull();
  });
});

describe("senhas e CSV", () => {
  it("senha provisória legível", () => {
    for (let i = 0; i < 50; i++) expect(gerarSenhaProvisoria()).toMatch(/^[A-HJ-NP-Z][a-hj-np-z][2-9][a-hj-np-z]-[A-HJ-NP-Z][a-hj-np-z][2-9][a-hj-np-z]$/);
    expect(validarForcaSenha("curta")).toBeTruthy();
    expect(validarForcaSenha("SenhaBoa123")).toBeNull();
  });
  it("CSV com ; e aspas", () => {
    expect(gerarCsv(["a", "b"], [["x;y", 'diz "oi"']])).toBe('﻿a;b\r\n"x;y";"diz ""oi"""');
  });
});
