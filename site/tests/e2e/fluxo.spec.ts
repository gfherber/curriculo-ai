import { writeFileSync, mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { pdfLinkedinFalso } from "../fixtures/linkedin-falso";

/** Sem rolagem para os lados no celular */
async function semRolagemLateral(p: Page) {
  const largura = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(largura).toBeLessThanOrEqual(1);
}

test("fluxo completo: monta, vê prévia, entra com código, paga (demo) e baixa o PDF", async ({ page }) => {
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(String(e)));

  await page.goto("/?utm_source=tiktok&utm_medium=video&utm_campaign=teste-e2e");
  await semRolagemLateral(page);
  await page.getByTestId("area-primeiro-emprego").click();
  await page.waitForURL(/\/cv\//);
  await semRolagemLateral(page);

  // Importa do LinkedIn
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/linkedin.pdf", await pdfLinkedinFalso("pt"));
  await page.getByText("Importar do LinkedIn").click();
  await page.getByTestId("arquivo-linkedin").setInputFiles("test-results/linkedin.pdf");
  await expect(page.getByText(/Li 3 experiência/)).toBeVisible();
  await expect(page.locator("#nome")).toHaveValue("Carlos Souza Teste");

  // Edita um campo e confere que salvou
  await page.locator("#cargo").fill("Jovem Aprendiz");
  await expect(page.getByText("Salvo ✓")).toBeVisible();

  // Prévia com marca d'água e troca de modelo
  await page.getByRole("button", { name: "Ver prévia" }).click();
  const modal = page.getByRole("dialog");
  await expect(modal.getByTestId("folha")).toContainText("Carlos Souza Teste");
  await expect(modal.locator(".marca-dagua")).toHaveCount(1);
  await modal.getByRole("radio", { name: /Tradicional/ }).click();
  await expect(modal.getByTestId("folha")).toHaveClass(/serif/);
  await modal.getByRole("button", { name: "Fechar" }).click();

  // Recarrega: o que foi digitado continua lá
  await page.waitForTimeout(1200);
  await page.reload();
  await expect(page.locator("#cargo")).toHaveValue("Jovem Aprendiz");

  // Vai para revisar e baixar
  await page.getByRole("button", { name: /6\. Revisar/ }).click();
  await semRolagemLateral(page);
  await page.getByTestId("baixar").click();
  await page.waitForURL(/\/entrar/);
  await page.locator("#email").fill(`e2e-${Date.now()}@exemplo.com`);
  await page.getByRole("button", { name: "Receber código" }).click();
  const codigo = (await page.getByTestId("codigo-demo").locator("b").textContent())!.trim();
  await page.locator("#codigo").fill("000000" === codigo ? "111111" : "000000");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText(/Código incorreto/)).toBeVisible();
  await page.locator("#codigo").fill(codigo);
  await page.getByRole("button", { name: "Entrar" }).click();

  await page.waitForURL(/\/baixar\//);
  await semRolagemLateral(page);
  await page.getByTestId("comprar-download").click();
  await page.waitForURL(/\/pagar\//);
  await expect(page.getByText("R$ 9,90")).toBeVisible();
  await page.getByTestId("simular").click();
  await page.waitForURL(/\/documento\//);

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("baixar-pdf").click()]);
  expect(download.suggestedFilename()).toBe("Curriculo-Carlos-Souza-Teste.pdf");
  const caminho = await download.path();
  const bytes = (await import("node:fs")).readFileSync(caminho!);
  expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  expect(bytes.toString("latin1")).not.toContain("PRÉVIA");

  // Conta mostra o currículo e o download
  await page.goto("/conta");
  await expect(page.getByText("Carlos Souza Teste · Jovem Aprendiz").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Baixar" })).toHaveCount(1);
  expect(erros).toEqual([]);
});

test("plano de 30 dias: paga uma vez e baixa direto depois", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("area-ti").click();
  await page.waitForURL(/\/cv\//);
  await page.locator("#nome").fill("Teste Passe");
  await expect(page.getByText("Salvo ✓")).toBeVisible();
  const cv = page.url();
  await page.goto(cv.replace("/cv/", "/baixar/"));
  await page.locator("#email").fill(`passe-${Date.now()}@exemplo.com`);
  await page.getByRole("button", { name: "Receber código" }).click();
  await page.locator("#codigo").fill((await page.getByTestId("codigo-demo").locator("b").textContent())!.trim());
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByTestId("comprar-passe").click();
  await page.waitForURL(/\/pagar\//);
  await expect(page.getByText("R$ 19,90")).toBeVisible();
  await page.getByTestId("simular").click();
  await page.waitForURL(/\/baixar\//);
  await expect(page.getByText(/plano de 30 dias está ativo/)).toBeVisible();
  await page.getByTestId("baixar-passe").click();
  await page.waitForURL(/\/documento\//);
});

test("páginas legais e painel respondem", async ({ page }) => {
  for (const p of ["/termos", "/privacidade", "/reembolso", "/contato"]) {
    const r = await page.goto(p);
    expect(r?.status()).toBe(200);
  }
  await page.goto("/painel");
  await page.locator("#senha").fill("demo-local");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("currículos começados")).toBeVisible();
});

test("link de currículo de outra pessoa não abre", async ({ page }) => {
  const r = await page.goto("/cv/" + "a".repeat(43));
  expect(r?.status()).toBe(200);
  await expect(page.getByText("Currículo não encontrado")).toBeVisible();
});
