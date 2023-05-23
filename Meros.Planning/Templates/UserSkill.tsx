import * as React from 'react'
import { EntityLine, EntityTable, TypeContext, ValueLine } from '@framework/Lines'
import { UserSkillCertificateEmbedded, UserSkillEntity, UserSkillMessage } from '../Meros.Planning';

export default function UserSkill(p: { ctx: TypeContext<UserSkillEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 3 });
  
  return (
    <div>
      <div className="row">
        <div className="col-sm-4">
          <EntityLine ctx={ctx.subCtx(s => s.user)} readOnly />
        </div>
        <div className="col-sm-4">
          <EntityLine ctx={ctx.subCtx(s => s.skillSubGroup)} />
        </div>
        <div className="col-sm-4">
          <ValueLine ctx={ctx.subCtx(s => s.level)} />
        </div>
      </div>
      <ValueLine ctx={ctx.subCtx(s => s.title, { labelColumns: 1 })} />

      <EntityTable ctx={ctx.subCtx(s => s.certificates)}
        label={`${UserSkillEntity.nicePropertyName(s => s.certificates)} (${UserSkillMessage.Optional.niceToString()})`}
        columns={EntityTable.typedColumns<UserSkillCertificateEmbedded>([
          {
            property: p => p.title,
            headerHtmlAttributes: { style: { width: "35%" } },
          },
          {
            property: p => p.issuer,
            headerHtmlAttributes: { style: { width: "20%" } },
          },
          {
            property: p => p.date,
            headerHtmlAttributes: { style: { width: "10%" } },
          },
          {
            property: p => p.expireDate,
            headerHtmlAttributes: { style: { width: "10%" } },
          },
          {
            property: p => p.certificateFile,
            headerHtmlAttributes: { style: { width: "20%" } },
          }
        ])}
      />
      <EntityTable ctx={ctx.subCtx(s => s.experiences)} />
      <EntityTable ctx={ctx.subCtx(s => s.trainings)} />
    </div>
  );
}
