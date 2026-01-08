import React from "react";
import { IBinding } from "@framework/Reflection";
import { Binding, EntityMultiSelect, EntityTable, EnumLine, FormGroup, OptionItem, TextAreaLine, TextBoxLine, TypeContext } from "@framework/Lines";
import { mlistItemContext } from "@framework/TypeContext";
import { is, isMListElement, MList, newMListElement } from "@framework/Signum.Entities";
import { EnumMultiSelect } from "@framework/Lines/EnumMultiSelect";
import { classes } from "@framework/Globals";
import { Multiselect } from 'react-widgets-up';
import { useForceUpdate } from "@framework/Hooks";
import { InitiationRequestCustomPropertyEmbedded, InitiationRequestEntity, InitiationRequestPropertyEntity } from "../Meros.PortfolioExt.InitiationRequest";

export function InitiationRequestCustomProperties(p: {
  ctx: TypeContext<InitiationRequestEntity>,
  properties: InitiationRequestPropertyEntity[]
}): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

  var mlist = ctx.subCtx(a => a.customProperties);
  var pr = InitiationRequestEntity.propertyRouteAssert(a => a.customProperties[0].element.value);

  return (
    <div>
      {p.properties.map(p => <CustomProperty key={p.id} property={p} ctx={
        new TypeContext<string | null>(ctx, undefined, pr,
          new BindingCustomProperty(mlist.value, p, mlist.binding.suffix)
        )} />)}
    </div>
  );
}

class BindingCustomProperty implements IBinding<string | null> {
  constructor(
    public mlist: MList<InitiationRequestCustomPropertyEmbedded>,
    public prop: InitiationRequestPropertyEntity,
    public suffix: string) {

  }

  getValue(): string | null {
    return this.mlist.singleOrNull(a => is(a.element.property, this.prop))?.element.value ?? null;
  }

  setValue(val: string | null) {
    var mle = this.mlist.singleOrNull(a => is(a.element.property, this.prop));

    if (mle) {
      if (val) {
        mle.element.value = val;
        mle.element.modified = true;
      } else {
        this.mlist.remove(mle);
      }
    } else {
      if (val) {
        this.mlist.push(newMListElement(InitiationRequestCustomPropertyEmbedded.New({
          property: this.prop,
          value: val
        })));
      } else {

      }
    }
  }
  getIsReadonly() {
    return false;
  }
  getIsHidden() {
    return false;
  }
  getError() {
    return this.mlist.singleOrNull(a => is(a.element.property, this.prop))?.element.error?.["value"];
  }
  setError(value: string | undefined): void {
    var elem = this.mlist.singleOrNull(a => is(a.element.property, this.prop))?.element;
    //if (elem)
    //{
    //  if (!value) {
    //    if (parent.error) delete parent.error[this.member];
    //  } else {
    //    if (!parent.Type) return;

    //    if (!parent.error) parent.error = {};

    //    parent.error[this.member] = value;
    //  }

    //}
  }
}

export function CustomProperty(p: { property: InitiationRequestPropertyEntity, ctx: TypeContext<string | null> }): JSX.Element | null {
  if (p.property.type == "Text")
    return <CustomPropertyText property={p.property} ctx={p.ctx} />;

  if (p.property.type == "Select")
    return <CustomPropertySelect property={p.property} ctx={p.ctx} />;

  if (p.property.type == "MultiSelect")
    return <CustomPropertyMultiSelect property={p.property} ctx={p.ctx} />;

  return <div className="alert alert-danger" role="alert">
    Not implemented {p.property.type}
  </div>;
}

export function CustomPropertyText(p: { property: InitiationRequestPropertyEntity, ctx: TypeContext<string | null> }): JSX.Element {
  return (
    <TextBoxLine ctx={p.ctx} label={p.property.displayName} helpText={p.property.helpText} valueHtmlAttributes={{
      placeholder: p.property.placeholder ?? undefined
    }} />
  );
}

export function CustomPropertySelect(p: { property: InitiationRequestPropertyEntity, ctx: TypeContext<string | null> }): JSX.Element {
  return (
    <EnumLine ctx={p.ctx} label={p.property.displayName} helpText={p.property.helpText} mandatory={p.property.isMandatory}
      optionItems={p.property.options.map<OptionItem>(o => ({ value: o.element.key, label: o.element.displayName }))} />
  );
}

export function CustomPropertyMultiSelect(p: { property: InitiationRequestPropertyEntity, ctx: TypeContext<string | null> }): JSX.Element {

  const forceUpdate = useForceUpdate();
  var dic = p.property.options.toObject(o => o.element.key, o => o.element.displayName);

  return (
    <FormGroup ctx={p.ctx!} error={p.ctx.error} label={p.property.displayName}
      helpText={p.property.helpText}>
      {inputId => <div className={classes(p.ctx.rwWidgetClass, p.property.isMandatory && p.ctx.value == null ? "sf-mandatory-widget" : undefined)}>
        <Multiselect<string>
          id={inputId}
          readOnly={p.ctx.readOnly}
          dataKey={e => e}
          textField={a => dic[a as string]}
          value={p.ctx.value?.split(",").map(a => a.trim()).filter(a => a)}
          data={Object.keys(dic)}
          onChange={(value, meta) => { p.ctx.value = value.join(",") ?? null; forceUpdate(); } }
          renderListItem={({ item }) => (dic[item as string] ?? item as string)}
          renderTagValue={({ item }) => (dic[item as string] ?? item as string)}
        />
      </div>}
    </FormGroup>
  );
}
