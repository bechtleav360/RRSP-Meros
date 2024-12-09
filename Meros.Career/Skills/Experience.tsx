import * as React from 'react'
import { DateTime } from 'luxon'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { EntityLine, EntityTable, TypeContext, AutoLine, EntityStrip, FormControlReadonly, FormGroup, TextBoxLine, CheckboxLine } from '@framework/Lines'
import { ExperienceEntity, ExperienceMessage, SkillEntity, UserSkillEntity } from '../Meros.Career';
import { FileLine } from '@extensions/Signum.Files/Files';
import { Lite, newMListElement } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { Navigator } from '@framework/Navigator';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { toAbsoluteUrl } from '@framework/AppContext';
import { classes } from '@framework/Globals';
import { useForceUpdate } from '@framework/Hooks';
import { SkillLevelStrip, SkillStrip } from './SkillLevelStrip';
import { OverlayTrigger, Popover } from 'react-bootstrap';

export default function Experience(p: { ctx: TypeContext<ExperienceEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  const [refreshKey, setRefreshKey] = React.useState<number>(0);


  async function handlePasteFromERMT() {
    const text = await navigator.clipboard.readText();
    var lines = text.split(/\r?\n/);

    function getRange(startLine: string, endLine: string): string | null {
      var index1 = lines.indexOf(startLine);
      if (index1 == -1)
        return null;

      var index2 = lines.indexOf(endLine, index1);
      if (index2 == -1)
        return null;

      return lines.slice(index1 + 1, index2).join("\n").trim() ?? null;
    }

    function getRangeToDate(startLine: string, endLine: string) {
      var text = getRange(startLine, endLine);

      if (text == null)
        return null;

      return DateTime.fromFormat(text, "dd.MM.yyyy").toISODate();
    }

    ctx.value.projectName = ctx.value.projectName || getRange("Projektname", "Name")!;
    ctx.value.customer = ctx.value.customer || getRange("Kunde", "Referenz verfügbar");
    ctx.value.from = ctx.value.from || getRangeToDate("von", "bis");
    ctx.value.to = ctx.value.to || getRangeToDate("bis", "Kurzbeschreibung");
    ctx.value.description = ctx.value.description || getRange("Kurzbeschreibung", "Projektrolle");
    ctx.value.modified = true;
    forceUpdate();
  }

  return (
    <div>

      <div className="row">
        <div className="col-sm-8">
          <EntityLine ctx={ctx.subCtx(s => s.user)} readOnly={!p.ctx.value.isNew} />
          <AutoLine ctx={ctx.subCtx(s => s.customer)}
            helpText={<CheckboxLine ctx={ctx.subCtx(a => a.inPreviousEmployer)} inlineCheckbox />} />
          <AutoLine ctx={ctx.subCtx(s => s.projectName)} />

          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(s => s.from)} />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(s => s.to)} />
            </div>
          </div>

          <AutoLine ctx={ctx.subCtx(s => s.description)} />


        </div>
        <div className="col-sm-4">
          <div className="alert alert-info">
     
            <strong>Already in eRMT?</strong>
            <button className="btn btn-sm btn-warning mx-2" onClick={handlePasteFromERMT}>
              <FontAwesomeIcon icon="paste" /> Paste from eRMT
            </button>
            <OverlayTrigger
              trigger="click"
              onToggle={show => forceUpdate()}
              placement={"bottom-end"}
              overlay={
                <Popover style={{ maxWidth: "unset" }}>
                  <Popover.Header as="h3">Paste from eRMT</Popover.Header>
                  <Popover.Body>
                    <ol>
                      <li>Using Chrome / Edge</li>
                      <li>Go to <a href="https://beat.bechtle.de/ermt?id=ermt_myprofile" target="_blank"> eRMT Portal</a></li>
                      <li>Scroll down to <strong>Projekterfahrung</strong> and <strong>open the desired project</strong></li>
                      <li>Select all the text in the modal, from the title <strong>Projekthistorie</strong> all the way until <strong>Speichern</strong> button, then copy (<code>Ctrl+C</code>)</li>
                      <li>Click in the button <strong>Paste from eRMT</strong></li>
                    </ol>
                  </Popover.Body>
                </Popover>
              }>
              <span className="sf-pointer bg-light" style={{
                width: "25px",
                display: "inline-block",
                textAlign: "center",
                borderRadius: "100%"
              }}>
                <FontAwesomeIcon icon="info" />
              </span>
            </OverlayTrigger>
          </div>

          <SkillStrip ctx={ctx.subCtx(a => a.usedSkills)} user={ctx.value.user} deps={[ctx.frame!.refreshCount, refreshKey]} onUserSkillChange={() => setRefreshKey(a => a + 1)} />
        </div>
      </div>

    </div>
  );


}


