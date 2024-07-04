import * as React from 'react'
import { DynamicTaskScriptEntity, TaskEntity } from '../Meros.Tasks'
import { TypeContext, AutoLine, EntityLine } from '@framework/Lines'
import CSharpCodeMirror from '@extensions/Signum.CodeMirror/CSharpCodeMirror';
import { useForceUpdate } from '@framework/Hooks';
import TypeHelpComponent from '@extensions/Signum.Eval/TypeHelp/TypeHelpComponent';

export default function DynamicTaskScript(p: { ctx: TypeContext<DynamicTaskScriptEntity> }): React.JSX.Element {


  const forceUpdate = useForceUpdate();

  function handleCodeChange(newScript: string) {
    const evalEntity = p.ctx.value.eval;
    evalEntity.modified = true;
    evalEntity.script = newScript;
    forceUpdate();
  }

  var ctx = p.ctx;
  return (
    <div>
      <EntityLine ctx={ctx.subCtx(b => b.project)} readOnly />
      <AutoLine ctx={ctx.subCtx(b => b.name)} />
      <AutoLine ctx={ctx.subCtx(b => b.order)} />

      <div className="row">
        <div className="col-sm-7">
          <div className="code-container">
            <pre style={{ border: "0px", margin: "0px" }}>{"void Execute(TaskEntity task, OperationSymbol operation, object?[]? args) {"}</pre>
            <CSharpCodeMirror script={ctx.value.eval.script ?? ""} onChange={handleCodeChange}
              onInit={cm => cm.setSize(null, 800)}
            />
            <pre style={{ border: "0px", margin: "0px" }} >{"}"}</pre>
          </div>
        </div>
        <div className="col-sm-5">
          <TypeHelpComponent mode="CSharp" initialType={TaskEntity.typeName} />
        </div>
      </div>
    </div>
  );
}
