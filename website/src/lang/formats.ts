/** Numbers, dates and word forms by the rules of a language. */
export function formats(locale: string) {
  const number = new Intl.NumberFormat(locale, { useGrouping: "always" });
  const dateTime = new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const rules = new Intl.PluralRules(locale);
  const num = (value: number) => number.format(value);
  return {
    num,
    money: (value: number) => (value < 0 ? "−$" : "$") + num(Math.abs(value)),
    date: (unixSeconds: number) => dateTime.format(unixSeconds * 1000),
    /** count(3, { one: "монета", few: "монеты", other: "монет" }) -> "3 монеты" */
    count(n: number, forms: { one: string; few?: string; other: string }) {
      const rule = rules.select(n);
      return `${num(n)} ${rule === "one" ? forms.one : rule === "few" ? forms.few ?? forms.other : forms.other}`;
    },
  };
}
