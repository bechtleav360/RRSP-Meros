import * as React from 'react'
import Markdown from 'react-markdown';
import { Alert, Overlay, Tooltip } from "react-bootstrap";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { EntityCombo, TypeContext, AutoLine, CheckboxLine, TextAreaLine, EntityBaseController, FormGroup, TextAreaLineController } from '@framework/Lines'
import { CareerPathEntity, ExperienceEntity, PracticeEntity, SkillLevelDescriptionEmbedded, SkillEntity, TrainingEntity, UserSkillEntity, CertificateEntity, CareerPathStepEntity, SkillState } from '../Meros.Career';
import { EntityLink, FindOptions, SearchControl, SearchValue } from '@framework/Search';
import { useForceUpdate, useInterval } from '@framework/Hooks';
import { mlistItemContext } from '@framework/TypeContext';
import { FrameMessage, getToString, newMListElement, is } from '@framework/Signum.Entities';
import { Tabs, Tab } from 'react-bootstrap';
import { Finder } from '@framework/Finder';
import { getQueryKey, getQueryNiceName } from '@framework/Reflection';
import TextArea from '@framework/Components/TextArea';
import { classes } from '@framework/Globals';
import { SkillLevel } from './SkillLevel';
import { SkillClient } from '../SkillClient';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { Entity } from '@framework/Signum.Entities';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { IconTypeaheadLine } from '@framework/Components/IconTypeahead';


export default function Skill(p: { ctx: TypeContext<SkillEntity> }): React.JSX.Element {

    const [isPreview, setIsPreview] = useIsPreview(p.ctx.value);
    const ctx = p.ctx.subCtx({ labelColumns: 2, readOnly: isPreview });
    const forceUpdate = useForceUpdate();

    function renderMain() {
        return (

            <div>


                {!p.ctx.readOnly && <a href="#" onClick={e => { e.preventDefault(); setIsPreview(!isPreview); }}>
                    <FontAwesomeIcon icon={isPreview ? "edit" : "eye"} className="me-1" />{isPreview ? "Edit" : "Preview"}
                </a>
                }
                <AutoLine ctx={ctx.subCtx(s => s.name)}
                    helpText={<CheckboxLine ctx={ctx.subCtx(s => s.isGeneral)} inlineCheckbox />}
                    extraButtons={vl => !isPreview && < CopyPromptButton skill={ctx.value} />} />
                {p.ctx.value.isNew || < AutoLine ctx={ctx.subCtx(s => s.state)} readOnly />}

                <div className="mt-4 mb-4">

                    {isPreview ?
                        <FormGroup ctx={ctx.subCtx(a => a.description)}>
                            {id => <Markdown>{ctx.value.description}</Markdown>}
                        </FormGroup>
                        :
                        <AutoLine ctx={ctx.subCtx(s => s.description)} />
                    }
                </div>

                {!isPreview && <AutoLine ctx={ctx.subCtx(s => s.numLevels)} valueColumns={4}
                    extraButtons={vl => (
                        <>
                            <a className="sf-line-button mx-1" onClick={async e => {
                                e.preventDefault();

                                const text = await navigator.clipboard.readText();

                                var pasteResult = await getDescriptions(text);


                                ctx.value.description = pasteResult.description ?? null;
                                ctx.value.numLevels = pasteResult.levels.length;
                                ctx.value.levelDescriptions = pasteResult.levels.map((d, i) => newMListElement(SkillLevelDescriptionEmbedded.New({
                                    level: i + 1,
                                    description: d
                                })));
                                ctx.value.modified = true;

                                forceUpdate();

                            }}><ChatGPTIcon />Paste Answer</a>

                            <a className="sf-line-button mx-1" onClick={async e => {
                                e.preventDefault();

                                const text = await navigator.clipboard.readText();

                                var pasteResult = await getDescriptionsFromMarkDown(text);

                                ctx.value.name = pasteResult.name ?? "";
                                ctx.value.description = pasteResult.description ?? null;
                                ctx.value.numLevels = 7;
                                ctx.value.levelDescriptions = Array.from({ length: 7 }, (_, i) =>
                                    newMListElement(SkillLevelDescriptionEmbedded.New({
                                        level: i + 1,
                                        description: pasteResult.levels[i] ?? ""
                                    }))
                                );
                                ctx.value.state = pasteResult.status ?? 'Draft';
                                ctx.value.modified = true;

                                forceUpdate();

                            }}><ChatGPTIcon />Paste v2025</a>
                        </>
                    )}
                    onChange={() => {

                        ctx.value.levelDescriptions.extract(a => a.element.level > ctx.value.numLevels);
                        Array.range(1, ctx.value.numLevels + 1)
                            .map(level => {
                                if (!ctx.value.levelDescriptions.some(a => a.element.level == level && a.element.practice == null))
                                    ctx.value.levelDescriptions.push(newMListElement(SkillLevelDescriptionEmbedded.New({ level: level })));
                            })

                        forceUpdate();
                    }} />
                }




                {
                    mlistItemContext(ctx.subCtx(a => a.levelDescriptions))
                        .filter(a => a.value.practice == null)
                        .orderBy(a => a.value.level)
                        .map(c =>
                            <div className="mb-2">
                                <MarkDownTextAreaLine key={c.value.level} isPreview={isPreview}
                                    label={<div><strong>Level {c.value.level}</strong> <br /><SkillLevel level={c.value.level} skill={ctx.value} /></div>}
                                    ctx={c.subCtx(a => a.description)}
                                    helpText={<div>

                                        {mlistItemContext(ctx.subCtx(a => a.levelDescriptions))
                                            .filter(c2 => c2.value.practice != null && c.value.level == c2.value.level)
                                            .map(c2 => <MarkDownTextAreaLine key={c2.value.practice!.id}
                                                isPreview={isPreview}
                                                ctx={c2.subCtx(a => a.description, { formGroupStyle: "Basic" })} label={<span style={{ color: "black" }}>
                                                    <a href="#" className="sf-line-button sf-remove" onClick={e => {
                                                        e.preventDefault();
                                                        ctx.value.levelDescriptions.extract(a => a.element == c2.value);
                                                        ctx.value.modified = true;
                                                        forceUpdate();

                                                    }} >{EntityBaseController.getRemoveIcon()}</a> Hint for <EntityLink lite={c2.value.practice!} /></span>} />)
                                        }
                                        {!isPreview &&
                                            <a href="#" className="sf-line-button sf-create" onClick={e => {
                                                e.preventDefault();
                                                Finder.find(PracticeEntity)
                                                    .then(p => {
                                                        if (!p)
                                                            return;

                                                        ctx.value.levelDescriptions.push(newMListElement(SkillLevelDescriptionEmbedded.New({ level: c.value.level, practice: p })));
                                                        ctx.value.modified = true;
                                                        forceUpdate();
                                                    });

                                            }}
                                            >{EntityBaseController.getCreateIcon()} Add Hint for Practice</a>
                                        }
                                    </div>}

                                />
                            </div>
                        )
                }
            </div>
        );
    }


    return (
        <div>

            {ctx.value.isNew && <Alert variant="warning">
                You are creating a new skill that will be seen by anyone, avoid creating skills that are:
                <ul>
                    <li>Too general (i.e. Mathematics)</li>
                    <li>Too old (i.e. MS Office 95)</li>
                    <li>Too unrelated with our core business (i.e. Woodworking)</li>
                </ul>
                Use the ChatGPT buttons to fill the descriptions/level descriptions and correct if needed.
            </Alert>}

            {p.ctx.readOnly && <Alert variant="info">
                Only Principals can change this Skill because it is in state Accepted or it is already in use by other Talents.
            </Alert>}

            {ctx.value.isNew && renderMain()}
            {!ctx.value.isNew && <Tabs defaultActiveKey="main">
                <Tab eventKey="main" title={<span>Main</span>} >
                    {renderMain()}
                </Tab>

                {getTab({
                    queryName: UserSkillEntity,
                    filterOptions: [
                        { token: UserSkillEntity.token(a => a.skill), value: ctx.value },
                    ],
                    columnOptions: [
                        { token: UserSkillEntity.token(a => a.entity.skillLevelFromTalent) },
                        { token: UserSkillEntity.token(a => a.entity.skillLevelFromPrincipal) },
                    ],
                    orderOptions: [{
                        token: UserSkillEntity.token(a => a.skillLevel),
                        orderType: "Descending"
                    }],
                })}

                {getTab({
                    queryName: CareerPathEntity,
                    filterOptions: [{
                        token: CareerPathEntity.token(a => a.entity.specificSkills).any().append(a => a.skill),
                        value: ctx.value,
                    }],
                })}

                {getTab({
                    queryName: CertificateEntity,
                    filterOptions: [{
                        token: CertificateEntity.token(a => a.entity.skillLevels).element().append(a => a.skill),
                        value: ctx.value,
                        removeElementWarning: true,
                    }],
                    columnOptionsMode: "Add",
                    columnOptions: [{
                        token: CertificateEntity.token(a => a.entity.skillLevels).element().append(a => a.level),
                    }],
                    orderOptions: [{
                        token: CertificateEntity.token(a => a.entity.skillLevels).element().append(a => a.level),
                        orderType: "Descending"
                    }],
                })}

                {getTab({
                    queryName: TrainingEntity,
                    filterOptions: [{
                        token: TrainingEntity.token(a => a.entity.skillLevels).element().append(a => a.skill),
                        value: ctx.value,
                        removeElementWarning: true,
                    }],
                    columnOptionsMode: "Add",
                    columnOptions: [{
                        token: TrainingEntity.token(a => a.entity.skillLevels).element().append(a => a.level),
                    }],
                    orderOptions: [{
                        token: TrainingEntity.token(a => a.entity.skillLevels).element().append(a => a.level),
                        orderType: "Descending"
                    }],
                })}

                {getTab({
                    queryName: ExperienceEntity,
                    filterOptions: [{
                        token: ExperienceEntity.token(a => a.entity.usedSkills).any(),
                        value: ctx.value,
                        removeElementWarning: true,
                    }],
                })}
            </Tabs>
            }
        </div>
    );
}


function getTab(fo: FindOptions) {

    return (
        <Tab eventKey={getQueryKey(fo.queryName)} title={<span>{getQueryNiceName(fo.queryName)} <SearchValue findOptions={fo} /></span>}>
            <SearchControl findOptions={fo} />
        </Tab>
    );
}


function MarkDownTextAreaLine(p: { ctx: TypeContext<string | null>, label?: React.ReactElement, helpText?: React.ReactElement, isPreview: boolean }) {

    const forceUpdate = useForceUpdate();

    function handleBlur(e: React.FocusEvent<any>) {
        const input = e.currentTarget as HTMLInputElement;
        var fixed = TextAreaLineController.autoFixString(input.value, true, false);
        if (fixed != (p.ctx.value ?? ""))
            p.ctx.value = fixed ?? null;

        forceUpdate();

    };

    return <FormGroup ctx={p.ctx} label={p.label} helpText={p.helpText}>
        {id => p.isPreview ? <Markdown>{p.ctx.value}</Markdown> :
            <TextArea value={p.ctx.value ?? ""}
                onChange={e => { p.ctx.value = e.currentTarget.value; forceUpdate(); }}
                onBlur={handleBlur}
                className={classes(p.ctx.formControlClass, p.ctx.memberInfo().required && !p.ctx.readOnly && !p.ctx.value && "sf-mandatory")} />
        }
    </FormGroup>

}


export function CopyPromptButton(p: { skill: SkillEntity }): React.JSX.Element | null {

    const supportsClipboard = (navigator.clipboard && window.isSecureContext);

    const link = React.useRef<HTMLAnchorElement>(null);
    const [showTooltip, setShowTooltip] = React.useState<boolean>(false);
    const elapsed = useInterval(showTooltip ? 1000 : null, 0, d => d + 1);

    React.useEffect(() => {
        setShowTooltip(false);
    }, [elapsed]);

    return (
        <span>
            <a ref={link} className="sf-line-button mx-1" onClick={handleCopyLiteButton} title={"Copy Prompt for ChatGPT"} >
                <ChatGPTIcon />Copy Prompt
            </a>
            <Overlay target={link.current} show={showTooltip} placement="bottom">
                <Tooltip>
                    {FrameMessage.Copied.niceToString()}
                </Tooltip>
            </Overlay>
        </span>
    );

    function handleCopyLiteButton(e: React.MouseEvent<any>) {
        e.preventDefault();
        const text = `Could you describe in two lines "${p.skill.name}" and enumerate concrete concepts that are required when learning it, from Level 1 to Level ${p.skill.numLevels || 5} of difficulty? not more than 40 words per level, each in a different title`;

        navigator.clipboard.writeText(text)
            .then(() => setShowTooltip(true));
    }
}

function ChatGPTIcon() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" style={{ width: "25px" }} className="me-1" shapeRendering="geometricPrecision" textRendering="geometricPrecision" imageRendering="optimizeQuality" fillRule="evenodd" clipRule="evenodd" viewBox="0 0 512 512">
            <rect fill="#10A37F" width="512" height="512" rx="104.187" ry="105.042" />
            <path fill="#fff" fillRule="nonzero" d="M378.68 230.011a71.432 71.432 0 003.654-22.541 71.383 71.383 0 00-9.783-36.064c-12.871-22.404-36.747-36.236-62.587-36.236a72.31 72.31 0 00-15.145 1.604 71.362 71.362 0 00-53.37-23.991h-.453l-.17.001c-31.297 0-59.052 20.195-68.673 49.967a71.372 71.372 0 00-47.709 34.618 72.224 72.224 0 00-9.755 36.226 72.204 72.204 0 0018.628 48.395 71.395 71.395 0 00-3.655 22.541 71.388 71.388 0 009.783 36.064 72.187 72.187 0 0077.728 34.631 71.375 71.375 0 0053.374 23.992H271l.184-.001c31.314 0 59.06-20.196 68.681-49.995a71.384 71.384 0 0047.71-34.619 72.107 72.107 0 009.736-36.194 72.201 72.201 0 00-18.628-48.394l-.003-.004zM271.018 380.492h-.074a53.576 53.576 0 01-34.287-12.423 44.928 44.928 0 001.694-.96l57.032-32.943a9.278 9.278 0 004.688-8.06v-80.459l24.106 13.919a.859.859 0 01.469.661v66.586c-.033 29.604-24.022 53.619-53.628 53.679zm-115.329-49.257a53.563 53.563 0 01-7.196-26.798c0-3.069.268-6.146.79-9.17.424.254 1.164.706 1.695 1.011l57.032 32.943a9.289 9.289 0 009.37-.002l69.63-40.205v27.839l.001.048a.864.864 0 01-.345.691l-57.654 33.288a53.791 53.791 0 01-26.817 7.17 53.746 53.746 0 01-46.506-26.818v.003zm-15.004-124.506a53.5 53.5 0 0127.941-23.534c0 .491-.028 1.361-.028 1.965v65.887l-.001.054a9.27 9.27 0 004.681 8.053l69.63 40.199-24.105 13.919a.864.864 0 01-.813.074l-57.66-33.316a53.746 53.746 0 01-26.805-46.5 53.787 53.787 0 017.163-26.798l-.003-.003zm198.055 46.089l-69.63-40.204 24.106-13.914a.863.863 0 01.813-.074l57.659 33.288a53.71 53.71 0 0126.835 46.491c0 22.489-14.033 42.612-35.133 50.379v-67.857c.003-.025.003-.051.003-.076a9.265 9.265 0 00-4.653-8.033zm23.993-36.111a81.919 81.919 0 00-1.694-1.01l-57.032-32.944a9.31 9.31 0 00-4.684-1.266 9.31 9.31 0 00-4.684 1.266l-69.631 40.205v-27.839l-.001-.048c0-.272.129-.528.346-.691l57.654-33.26a53.696 53.696 0 0126.816-7.177c29.644 0 53.684 24.04 53.684 53.684a53.91 53.91 0 01-.774 9.077v.003zm-150.831 49.618l-24.111-13.919a.859.859 0 01-.469-.661v-66.587c.013-29.628 24.053-53.648 53.684-53.648a53.719 53.719 0 0134.349 12.426c-.434.237-1.191.655-1.694.96l-57.032 32.943a9.272 9.272 0 00-4.687 8.057v.053l-.04 80.376zm13.095-28.233l31.012-17.912 31.012 17.9v35.812l-31.012 17.901-31.012-17.901v-35.8z" />
        </svg>
    );
}

interface PasteResult {
    name?: string;
    description?: string | null;
    levels: string[];
    status?: SkillState; // 0: Draft, 1: Accepted, 2: Rejected
}

function trimMarkdown(str: string) {

    return str
        .replace(/^[*\-# ]+/, '')
        .replace(/[*\- ]+$/, '');
}

function getDescriptions(text: string): PasteResult {

    if (!text)
        throw new Error("No text in the clipboard found");

    const lines = text.split(/\r?\n/)
        .filter(l => Boolean(l.trim()));

    if (lines.some(a => trimMarkdown(a).startsWith("Level "))) {
        const groups = lines.groupWhen(a => trimMarkdown(a).startsWith("Level "), false, "defaultGroup");
        return {
            description: groups.firstOrNull(a => a.key == null)?.elements.filter(a => !a.startsWith("#")).join("\n"),
            levels: groups.filter(a => a.key != null).map(a => a.elements.join("\n"))
        };
    }

    return {
        description: null,
        levels: lines.map(a => trimMarkdown(a))
    }
}

function getDescriptionsFromMarkDown(text: string): PasteResult {
    if (!text) throw new Error("No text in the clipboard found");

    // Split text into lines and extract the name from the first non-empty line
    const lines = text.split(/\r?\n/);
    const firstNonEmptyIdx = lines.findIndex(line => line.trim().length > 0);
    const nameLine = lines[firstNonEmptyIdx] ?? "";
    const name = nameLine.replace(/^#+\s*/, "").trim();

    // Split on headers like #### 1, #### 2, etc. to separate levels
    const parts = text.split(/^####\s*(\d+)[^\n\r]*$/gim);
    const descSectionLines = parts[0]?.split(/\r?\n/) ?? [];

    // Find the status line (e.g., "status: complete") and determine its value
    const statusLine = descSectionLines.find(line => /^status:/i.test(line.trim())) ?? null;
    let statusValue = "";
    let statusForField: SkillState = "Draft";
    if (statusLine) {
        const match = statusLine.match(/^status:\s*(\w+)/i);
        statusValue = match ? match[1].toLowerCase() : "";
        statusForField = statusValue === "complete" ? "Accepted" : "Draft";
    }

    // Filter out the name line, status line, and any "name:" lines from the description
    let descLines = descSectionLines.filter(line =>
        line.trim() !== "" &&
        line !== nameLine &&
        line !== statusLine &&
        !/^name:/i.test(line.trim())
    );

    // For statuses other than described/complete, prepend bold status line
    if (statusLine && !(statusValue === "described" || statusValue === "complete")) {
        descLines.unshift(`**${statusLine}**`);
    }

    const description = descLines.join("\n").trim() || null;

    // Extract level descriptions based on #### headers
    const levels: string[] = [];
    for (let i = 1; i < parts.length; i += 2) {
        const levelNum = parseInt(parts[i], 10);
        const levelContent = parts[i + 1]?.trim() || "";
        if (!isNaN(levelNum)) levels[levelNum - 1] = levelContent;
    }

    // Ensure at least 7 levels, filling missing ones with empty strings
    for (let i = 0; i < 7; i++) {
        if (!levels[i]) levels[i] = "";
    }

    return { name, description, levels, status: statusForField };
}
export function useIsPreview(entity: Entity): [boolean, (val: boolean) => void] {

    const [isPreview, setIsPreview] = React.useState(!entity.isNew);

    React.useEffect(() => {
        if (isPreview != !entity.isNew)
            setIsPreview(!entity.isNew);
    }, [entity]);

    return [isPreview, setIsPreview]
}


