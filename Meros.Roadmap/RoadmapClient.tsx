import * as React from 'react'
import { RouteObject } from 'react-router'
import { EntitySettings } from '@framework/Navigator'
import * as Navigator from '@framework/Navigator'
import * as Finder from '@framework/Finder'
import * as AppContext from "@framework/AppContext"
import { EntityCombo } from '@framework/Lines';
import { ImportComponent } from '@framework/ImportComponent'
import { EventEntity, MilestoneRoadmapMixin, RoadmapEntity, RoadmapMessage, RoadmapTopicEntity } from './Meros.Roadmap'
import { MilestoneEntity, ProjectProtocolMixin } from '../Meros.Protocol/Meros.Protocol'
import { EncryptedProjectStringFormatter } from '../Meros.Protocol/ProtocolClient'
import { JavascriptMessage, Lite, getToString, toLite } from '@framework/Signum.Entities'
import { TextHighlighter } from '@framework/Components/Typeahead'
import { useAPI } from '@framework/Hooks'
import { LockedContent, LockedIcon, decryptData, getCryptoKey, useCryptoKey } from '../Meros.Protocol/Cryptography'
import { CustomFontAwesomeIcon } from '@framework/SearchControl/SearchControlLoaded'
import { DateTime } from 'luxon'
import { ProjectEntity } from '../Meros.Project/Meros.Project'
export function start(options: { routes: RouteObject[] }) {

  options.routes.push({ path: "/roadmap/:roadmapId?", element: <ImportComponent onImport={() => import("./Templates/RoadmapPage")} /> });

  Navigator.addSettings(new EntitySettings(RoadmapEntity, m => import('./Templates/Roadmap'), {
    renderEntity: r => <EncryptedRoadmap lite={toLite(r, r.isNew)} />,
    renderLite: (lite, subStr) => <EncryptedRoadmap lite={lite} />
  }));

  Navigator.addSettings(new EntitySettings(RoadmapTopicEntity, m => import('./Templates/RoadmapTopic'), {
    renderEntity: r => <EncryptedRoadmapTopic lite={toLite(r, r.isNew)} />,
    renderLite: (lite, subStr) => <EncryptedRoadmapTopic lite={lite} />
  }));

  Navigator.addSettings(new EntitySettings(EventEntity, m => import('./Templates/Event'), {
    renderEntity: r => <EncryptedEvent lite={toLite(r, r.isNew)} />,
    renderLite: (lite, subStr) => <EncryptedEvent lite={lite}  />
  }));

  Navigator.getSettings(MilestoneEntity)?.overrideView(vr => {
    vr.insertAfterLine(a => a.responsible, ctx => [
      <EntityCombo ctx={ctx.subCtx(MilestoneRoadmapMixin).subCtx(m => m.roadmapTopic)}
        findOptions={{
          queryName: RoadmapTopicEntity,
          filterOptions: [{ token: RoadmapTopicEntity.token(t => t.roadmap.entity?.project), value: ctx.value.project }]
        }}
      />]);

    vr.replaceFindOptions((fo, e) => fo.queryName == MilestoneEntity && e.type == EntityCombo, fo => {
      fo.filterOptions?.push({ token: MilestoneEntity.token(m => m.entity).mixin(MilestoneRoadmapMixin).append(m => m.roadmapTopic), operation: 'DistinctTo', value: null})
    });

  })

  Finder.addSettings({
    queryName: RoadmapEntity,
    hiddenColumns: [
      { token: RoadmapEntity.token(a => a.project) },
      { token: RoadmapEntity.token(a => a.project.entity?.enableEncryption) }
    ],
    formatters: {
      "RoadmapChart": new Finder.CellFormatter((val, ctx) => val && <a href="#" onClick={e => AppContext.pushOrOpenInTab(`/roadmap/${val}`, e)}>{RoadmapMessage.RoadmapChart.niceToString()} </a>, true)
    },
  });

  Finder.addSettings({
    queryName: RoadmapTopicEntity,
    hiddenColumns: [
      { token: RoadmapTopicEntity.token(a => a.roadmap.entity?.project) },
      { token: RoadmapTopicEntity.token(a => a.roadmap.entity?.project.entity?.enableEncryption) }
    ],
  });

  Finder.addSettings({
    queryName: EventEntity,
    hiddenColumns: [
      { token: EventEntity.token(a => a.project) },
      { token: EventEntity.token(a => a.project.entity?.enableEncryption) }
    ],
  });

  Finder.registerPropertyFormatter(RoadmapEntity.tryPropertyRoute(r => r.name),
    new Finder.CellFormatter((val, ctx) => <EncryptedProjectStringFormatter data={val} ctx={ctx} />, true));

  Finder.registerPropertyFormatter(RoadmapTopicEntity.tryPropertyRoute(r => r.name),
    new Finder.CellFormatter((val, ctx) => <EncryptedProjectStringFormatter data={val} ctx={ctx} projectToken={RoadmapTopicEntity.token(r => r.roadmap.entity?.project).token}
    />, true));

  Finder.registerPropertyFormatter(EventEntity.tryPropertyRoute(r => r.name),
    new Finder.CellFormatter((val, ctx) => <EncryptedProjectStringFormatter data={val} ctx={ctx} />, true));

  Finder.registerPropertyFormatter(EventEntity.tryPropertyRoute(r => r.description),
    new Finder.CellFormatter((val, ctx) => <EncryptedProjectStringFormatter data={val} ctx={ctx} multiLine />, true));
}

export function stripHtml(html: string) {
  let tmp = document.createElement("DIV");
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || "";
}

export function EncryptedEvent(p: { lite: Lite<EventEntity> }) {
  if (!p.lite)
    return null;
  var event = Finder.useInDBMany(p.lite, {
    name: EventEntity.token(e => e.name),
    date: EventEntity.token(e => e.date),
    isEncrypted: EventEntity.token(e => e.project.entity?.enableEncryption),
    project: EventEntity.token(e => e.project),
  }, [p.lite]); 
  var cryptoKey = useCryptoKey(event?.project);
  var decryptedData = useAPI(() => event == null || cryptoKey == null ? Promise.resolve(null) : decryptData(cryptoKey, event.name), [event, cryptoKey]);

  if (event === undefined || cryptoKey === undefined || decryptedData === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  if (event == null)
    return null;

  var date = DateTime.fromISO(event.date).toLocaleString();
  if (!event.isEncrypted)
    return (<span >{event.name} at {date}</span>);

  if (cryptoKey === null)
    return <LockedIcon />;

  return (<span >{decryptedData} at {date}</span>);
}

export function EncryptedRoadmapTopic(p: { lite: Lite<RoadmapTopicEntity> }) {
  if (!p.lite)
    return null;
  var topic = Finder.useInDBMany(p.lite, {
    name: RoadmapTopicEntity.token(e => e.name),
    isEncrypted: RoadmapTopicEntity.token(e => e.roadmap.entity?.project.entity?.enableEncryption),
    project: RoadmapTopicEntity.token(e => e.roadmap.entity!.project),
  }, [p.lite]);
  var cryptoKey = useCryptoKey(topic?.project);
  var decryptedData = useAPI(() => topic == null || cryptoKey == null ? Promise.resolve(null) : decryptData(cryptoKey, topic.name), [topic, cryptoKey]);

  if (topic === undefined || cryptoKey === undefined || decryptedData === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  if (topic == null)
    return null;

  if (!topic.isEncrypted)
    return (<span >{topic.name}</span>);

  if (cryptoKey === null)
    return <LockedIcon />;


  return (<span >{decryptedData}</span>);
}

export function EncryptedRoadmap(p: { lite: Lite<RoadmapEntity> }) {
  if (!p.lite)
    return null;
  var roadmap = Finder.useInDBMany(p.lite, {
    name: RoadmapEntity.token(e => e.name),
    isEncrypted: RoadmapEntity.token(e => e.project.entity?.enableEncryption),
    project: RoadmapEntity.token(e => e.project),
  }, [p.lite]);
  var cryptoKey = useCryptoKey(roadmap?.project);
  var decryptedData = useAPI(() => roadmap == null || cryptoKey == null ? Promise.resolve(null) : decryptData(cryptoKey, roadmap.name), [roadmap, cryptoKey]);

  if (roadmap === undefined || cryptoKey === undefined || decryptedData === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;
  
  if (roadmap == null)
    return null;

  if (!roadmap.isEncrypted)
    return (<span >{roadmap.name}</span>);

  if (cryptoKey === null)
    return <LockedIcon />;

  return (<span >{decryptedData}</span>);
}

export function EncryptedText(p: { project: Lite<ProjectEntity>, isEncrypted: boolean, text: string, cryptoKey: CryptoKey | null, children?: (text: string | null) => React.ReactNode }) {
  var children = p.children ?? (text => text);

  var decryptedData = useAPI(() => !p.isEncrypted ? Promise.resolve(p.text ?? "") : p.cryptoKey == null ? "" : decryptData(p.cryptoKey!, p.text), [p.text, p.cryptoKey]);

  if (decryptedData === undefined)
    return JavascriptMessage.loading.niceToString();

  return children(decryptedData);
}
