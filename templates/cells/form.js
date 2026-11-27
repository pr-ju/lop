// Form — Combine multiple inputs
const settings = view(Inputs.form({
  name: Inputs.text({label: "Name"}),
  enabled: Inputs.toggle({label: "Enabled"}),
  amount: Inputs.range([0, 10], {label: "Amount", step: 1})
}));
