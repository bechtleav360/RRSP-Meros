import React from "react";
import { AutoLine, EntityLine, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { WBSItemEntity } from "../Meros.Planning.WBS";

export default function WBSItem(p: { ctx: TypeContext<WBSItemEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4});

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.project)} readOnly />
      <EntityLine ctx={ctx.subCtx(s => s.parent)} findOptions={{
        queryName: WBSItemEntity,
        filterOptions: [
          { token: WBSItemEntity.token(w => w.project), value: ctx.value.project, frozen: true },
          !ctx.value.isNew ? { token: WBSItemEntity.token(w => w.entity), operation: 'DistinctTo', value: p.ctx.value, frozen: true } : undefined,
          !ctx.value.isNew ? { token: WBSItemEntity.token(w => w.code), operation: 'NotStartsWith', value: ctx.value.code, frozen: true } : undefined
        ],
        orderOptions: [{ token: WBSItemEntity.token(w => w.code), orderType: 'Ascending' }]
      }} />
      <AutoLine ctx={ctx.subCtx(s => s.deliveryItem)} />
      <AutoLine ctx={ctx.subCtx(s => s.description)} />
      <AutoLine ctx={ctx.subCtx(s => s.estimate)} />
      <AutoLine ctx={ctx.subCtx(s => s.uncertainty)} />
      <AutoLine ctx={ctx.subCtx(s => s.skillOrArea)} />
      <AutoLine ctx={ctx.subCtx(s => s.isRoadmap)} />
      <AutoLine ctx={ctx.subCtx(s => s.isEpic)} />
      <AutoLine ctx={ctx.subCtx(s => s.isBookable)} />
    </div>
  );
}
