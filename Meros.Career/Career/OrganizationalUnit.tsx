import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine } from '@framework/Lines'
import { CareerPathEntity, OrganizationalUnitEntity, PracticeEntity, SkillEntity, UserSkillEntity } from '../Meros.Career';
import { SearchControl } from '@framework/Search';

export default function OrganizationalUnit(p: { ctx: TypeContext<OrganizationalUnitEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>

      <div className="row">
        <div className="col-sm-9">
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
        </div>
        <div className="col-sm-3">
      <AutoLine ctx={ctx.subCtx(s => s.order)} />
        </div>
      </div>

      <AutoLine ctx={ctx.subCtx(s => s.principals)} />

      {ctx.value.isNew || <SearchControl showTitle="display-6" findOptions={{
        queryName: PracticeEntity,
        filterOptions: [{
          token: PracticeEntity.token(a => a.organizationalUnit),
          value: ctx.value,
        }],
        orderOptions: [{
          token: PracticeEntity.token(a => a.entity.order),
          orderType: "Ascending"
        }]
      }} />}

      {ctx.value.isNew || <SearchControl showTitle="display-6" findOptions={{
        queryName: CareerPathEntity,
        filterOptions: [{
          token: CareerPathEntity.token(a => a.organizationalUnit),
          value: ctx.value,
        }],
        orderOptions: [{
          token: CareerPathEntity.token(a => a.relatedToPractice?.entity?.order),
          orderType: "Ascending"
        },
          {
            token: CareerPathEntity.token(a => a.entity.order),
            orderType: "Ascending"
          }]
      }} />}
    </div>
  );
}

