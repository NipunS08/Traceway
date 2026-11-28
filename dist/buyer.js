/* Isolated viewer. It consumes the public snapshot and never opens the manufacturer's database. */
(() => {
  const target = document.getElementById("passport");
  const names = {
    productName: "Product identity",
    materials: "Materials",
    assemblyCountry: "Assembly country",
    componentOrigins: "Reviewed input origins",
    certifications: "Certifications",
  };
  function append(tag, txt, parent = target) {
    const node = document.createElement(tag);
    node.textContent = txt;
    parent.append(node);
    return node;
  }
  try {
    const fragment = location.hash.slice(1);
    if (!fragment || fragment.length > 80000) throw Error();
    const data = JSON.parse(
      new TextDecoder().decode(
        Uint8Array.from(
          atob(fragment.replace(/-/g, "+").replace(/_/g, "/")),
          (c) => c.charCodeAt(0),
        ),
      ),
    );
    for (const [key, label] of Object.entries(names)) {
      if (!Object.hasOwn(data, key)) continue;
      const refs = data.evidence?.[key];
      if (
        !Array.isArray(refs) ||
        !refs.length ||
        !refs.every(
          (x) => typeof x === "string" && /^EV-[a-f0-9-]{13}$/.test(x),
        )
      )
        continue;
      const value = data[key];
      if (key === "componentOrigins") {
        if (!Array.isArray(value) || value.length !== refs.length) continue;
        append("h2", label);
        append(
          "p",
          "These references cover received inputs. Consumption in an individual finished unit remains unverified.",
        );
        value.forEach((v, i) => {
          if (typeof v.component === "string" && typeof v.country === "string")
            append("p", v.component + " · " + v.country + " · " + refs[i]);
        });
      } else if (
        typeof value === "string" ||
        (Array.isArray(value) && value.every((v) => typeof v === "string"))
      ) {
        append("h2", label);
        append("p", Array.isArray(value) ? value.join(", ") : value);
        append("small", refs.join(", "));
      }
    }
    if (!target.childElementCount) throw Error();
  } catch {
    target.replaceChildren();
    append("p", "Open a buyer link generated from an approved publication.");
  }
})();
