import * as React from 'react'
import { TypeContext } from '@framework/Lines'
import { ProtocolExcelImportModel } from '../Meros.Protocol';
import { FileLine } from '@extensions/Signum.Files/Files';

export default function ProtocolExcelImport(p: { ctx: TypeContext<ProtocolExcelImportModel> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  
  return (
    <div>
      <FileLine ctx={ctx.subCtx(n => n.file)} />
    </div>
  );
}

