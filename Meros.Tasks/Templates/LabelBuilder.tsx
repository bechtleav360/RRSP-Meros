import * as React from 'react'
import { LabelEntity, LabelTypeEntity } from '../Meros.Tasks'
import { TypeContext, EntityCombo, EntityStrip, Binding } from '@framework/Lines'
import { useForceUpdate } from '@framework/Hooks';
import { MList, Lite, is, newMListElement, getToString } from '@framework/Signum.Entities';
import { useEffect } from 'react';
import { IDomainEntity, ProjectEntity } from '../../Meros.Project/Meros.Project';


export function ExtraLabelsStrip(p: { ctx: TypeContext<MList<LabelEntity>>, domain: Lite<IDomainEntity>, onChange?: () => void, vertical?: boolean }): React.JSX.Element {

  return (
    <EntityStrip ctx={p.ctx} vertical={p.vertical}
      label="Extra labels"
      filterRows={(ctxs: TypeContext<LabelEntity>[]) => ctxs.filter(a => a.value.type == null)}
      findOptions={{
        queryName: LabelEntity,
        filterOptions: [{ token: LabelEntity.token(a => a.domain), value: p.domain },
        {
          token: LabelEntity.token(a => a.type),
          operation: "EqualTo",
          value: null
        }]
      }}
      onChange={p.onChange}
      />
  );
}

export function LabelCombo(p: { ctx: TypeContext<MList<LabelEntity>>, domain: Lite<IDomainEntity>, labelType: LabelTypeEntity, onChange?: () => void }): React.JSX.Element {

  var labelRef = React.useRef<LabelEntity | undefined>(undefined);
  var currentLabel = p.ctx.value.firstOrNull(a => is(a.element.type, p.labelType))?.element;
  const forceUpdate = useForceUpdate();

  useEffect(() => {
    labelRef.current = currentLabel;
    forceUpdate();
  }, [currentLabel]);

  var binding = Binding.create(labelRef, a => a.current);

  binding.forceError = p.ctx.error;

  const virtualCtx = new TypeContext<any>(p.ctx, undefined, undefined as any, binding);

  
  return (
    <EntityCombo
      
      ctx={virtualCtx}
      label={getToString(p.labelType)}
      onChange={ce => {
        if (!is(ce.oldValue, ce.newValue)) {
          if (ce.oldValue)
            p.ctx.value.extract(a => is(a.element, ce.oldValue));

          if (ce.newValue)
            p.ctx.value.push(newMListElement(ce.newValue));

          p.ctx.value = p.ctx.value; //modify parent
        } else {
          p.ctx.value.single(a => is(a.element, ce.oldValue)).element = ce.newValue;
        }

        if (p.onChange)
          p.onChange();

        forceUpdate();
      }}
      type={{ name: LabelEntity.typeName }}
      findOptions={{
        queryName: LabelEntity,
        filterOptions: [
          { token: LabelEntity.token(a => a.domain), value: p.domain },
          {
            token: LabelEntity.token(a => a.type),
            operation: "EqualTo",
            value: p.labelType
          }],
        columnOptions: [{ token: LabelEntity.token(a => a.entity.color) }],
        columnOptionsMode: "ReplaceAll",
      }}
    />
  );
}
