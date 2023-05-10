import * as React from 'react'
import { Binding, EntityCombo, EntityLine, EntityTable, TypeContext, ValueLine } from '@framework/Lines'
import { useForceUpdate } from '@framework/Hooks';
import { CommunicationLetterEntity, CommunicationLetterItemEmbedded } from '../Agile360.ProMT';
import { FileLine } from '@extensions/Signum.Files/Files';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';

export default function CommunicationLetter(p: { ctx: TypeContext<CommunicationLetterEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  const forceUpdate = useForceUpdate();

  return (
    <div>      

      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(n => n.project)} readOnly />
          <EntityCombo ctx={ctx.subCtx(n => n.letterType)} />
        </div>
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(n => n.date)} />
        </div>
      </div>

      <ValueLine ctx={ctx.subCtx(n => n.title, { labelColumns:2 })} />

      <label>{CommunicationLetterEntity.nicePropertyName(n => n.description)}</label>
      <HtmlEditorLine ctx={ctx.subCtx(cl => cl.description)} readOnly={ctx.readOnly} />

      <EntityTable ctx={ctx.subCtx(n => n.items)} columns={EntityTable.typedColumns<CommunicationLetterItemEmbedded>([
        {
          property: ectx => ectx.name,
          template: (ectx) => <ValueLine ctx={ectx.subCtx(c => c.name)} />,
          headerHtmlAttributes: { style: { width: "20%" } },
        },
        {
          property: ectx => ectx.description,
          template: (ectx) => <ValueLine ctx={ectx.subCtx(c => c.description)} />,
          headerHtmlAttributes: { style: { width: "30%" } },
        },
        {
          property: ectx => ectx.internalLink,
          template: (ectx) => <ValueLine ctx={ectx.subCtx(c => c.internalLink)} />,
          headerHtmlAttributes: { style: { width: "15%" } },
        },
        {
          property: ectx => ectx.externalLink,
          template: (ectx) => <ValueLine ctx={ectx.subCtx(c => c.externalLink)} />,
          headerHtmlAttributes: { style: { width: "15%" } },
        },
        {
          property: ectx => ectx.attachment,
          template: (ectx) => <FileLine ctx={ectx.subCtx(c => c.attachment)} />,
          headerHtmlAttributes: { style: { width: "15%" } },
        }
      ])} />
    </div>
  );
}

