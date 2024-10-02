import * as React from 'react'
import { EntityLine, TypeContext, AutoLine, TextBoxLine, TimeLine, CheckboxLine, EntityStrip } from '@framework/Lines'
import { FileLine } from '@extensions/Signum.Files/Files';
import { DocumentationImageEntity, VideoEntity } from '../Meros.Videos';
import { CustomHtmlEditor } from './CustomHtmlEditor';
import { useForceUpdate } from '../../../Framework/Signum/React/Hooks';

export default function Video(p: { ctx: TypeContext<VideoEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.name)} />
          <AutoLine ctx={ctx.subCtx(s => s.description)} />
          <FileLine ctx={ctx.subCtx(s => s.thumbnail)} accept="image/*" helpText="Recommended size: 238px x 134px" />
          <CheckboxLine ctx={ctx.subCtx(s => s.restrictAccess)} inlineCheckbox="block"
            helpText={<div className="ms-2"><EntityStrip ctx={ctx.subCtx(s => s.allowedRoles, { formGroupStyle: 'LabelColumns', labelColumns:4 })} /></div>} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.shortDescription)} />
          <EntityLine ctx={ctx.subCtx(s => s.category)} />
          <FileLine ctx={ctx.subCtx(s => s.video)} accept="video/*,application/pdf" onChange={forceUpdate} />
          <TimeLine ctx={ctx.subCtx(s => s.duration)} valueHtmlAttributes={{ placeholder: "hh:mm:ss" }} />
        </div>
      </div>
      <hr />
      {ctx.value.video == null && < CustomHtmlEditor ctx={ctx.subCtx(t => t.content)} imagePr={DocumentationImageEntity.propertyRouteAssert(a => a.file)} />}
    </div>
  );
}
