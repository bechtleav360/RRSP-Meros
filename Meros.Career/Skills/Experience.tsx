import * as React from 'react'
import { EntityLine, EntityTable, TypeContext, AutoLine } from '@framework/Lines'
import { ExperienceEntity } from '../Meros.Career';
import { FileLine } from '@extensions/Signum.Files/Files';

export default function Experience(p: { ctx: TypeContext<ExperienceEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 3 });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(s => s.user)} readOnly />
        </div>
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(s => s.skill)} readOnly />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.educationType)} readOnly />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.name)} readOnly />
        </div>
      </div>

      <AutoLine ctx={ctx.subCtx(s => s.description)} readOnly />

      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(s => s.duration)} readOnly />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(s => s.date)} readOnly />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(s => s.expireDate)} readOnly />
        </div>
      </div>

      <FileLine ctx={ctx.subCtx(s => s.certificateFile)} readOnly />
    </div>
  );
}
