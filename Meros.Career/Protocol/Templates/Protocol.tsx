import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, CheckboxLine, TextAreaLine, EntityBaseController } from '@framework/Lines'
import { EntityLink, SearchControl } from '@framework/Search';
import { useForceUpdate } from '@framework/Hooks';
import { mlistItemContext } from '@framework/TypeContext';
import { getToString, newMListElement } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { ProtocolEntity } from '../Meros.Career.Protocol';
import Markdown from 'react-markdown';
import { MultiFileLine } from '@extensions/Signum.Files/Files';

export default function Protocol(p: { ctx: TypeContext<ProtocolEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx.subCtx({ labelColumns: 2, formGroupStyle: 'Basic' });

  return (
    <div>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(pr => pr.user)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(pr => pr.type)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(pr => pr.date)} />
        </div>
      </div>
      <AutoLine ctx={ctx.subCtx(pr => pr.title)} />
      <div className="row">
        {!ctx.readOnly && <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(pr => pr.text)} onChange={forceUpdate}/>
        </div>}
        <div className={`col-sm-${ctx.readOnly ? 12 : 6}`}>
          <label>Preview</label>
          <div className='form-control form-control-sm' style={{minHeight: 50}}><Markdown >{ctx.value.text}</Markdown></div>
          
        </div>
      </div>

      <MultiFileLine ctx={ctx.subCtx(pr => pr.attachments)} />
    </div>
  );
}

