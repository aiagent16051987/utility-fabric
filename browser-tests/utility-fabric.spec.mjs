import {test,expect} from "@playwright/test";
test("dashboard and module discovery render",async({page})=>{
 await page.goto("/");
 await expect(page).toHaveTitle(/Utility Fabric/);
 await expect(page.getByRole("heading",{name:"Find compatible utilities"})).toBeVisible();
 await expect(page.locator(".discovery-results").getByText("Smart Forms",{exact:true})).toBeVisible();
 await expect(page.locator(".discovery-results").getByText("Evidence Packager",{exact:true})).toBeVisible();
});
test("search filters module catalogue",async({page})=>{
 await page.goto("/");
 const search=page.getByRole("searchbox",{name:"Search modules"});
 await search.fill("evidence");
 await expect(page.locator(".discovery-results")).toContainText("Evidence Packager");
 await expect(page.locator(".discovery-results")).not.toContainText("Smart Forms");
});
test("host target compatibility is displayed",async({page})=>{
 await page.goto("/");
 await page.getByLabel("Host target").selectOption("pi-browser");
 await expect(page.locator(".compat-ok").first()).toBeVisible();
});
test("permission controls require an explicit decision",async({page})=>{
 await page.goto("/");
 const grant=page.getByRole("button",{name:"Grant"}).first();
 page.once("dialog",dialog=>dialog.accept());
 await grant.click();
 await expect(page.locator(".permission-row").first()).toContainText("Granted");
 await page.getByRole("button",{name:"Revoke"}).first().click();
 await expect(page.locator(".permission-row").first()).toContainText("Denied");
});
test("smart form validation and evidence hashing work",async({page})=>{
 await page.goto("/");
 await page.getByRole("button",{name:"Validate form"}).click();
 await expect(page.locator(".result").first()).toContainText("required");
 await page.getByLabel("Evidence text").fill("abc");
 await page.getByRole("button",{name:"Create integrity hash"}).click();
 await expect(page.locator("pre.result")).toContainText("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});
