import React, { useState } from 'react';
import svgPaths from "../imports/svg-igbqms1wb4";
import clsx from "clsx";
import imgFlag from "figma:asset/cb2758ed1f7b6efb95b7f6bf90672aac0488acae.png";
import { AstraLogo } from './AstraLogo';
import { HoverCard, HoverCardContent, HoverCardTrigger } from './ui/hover-card';
import { Plus, Ticket as TicketIcon } from 'lucide-react';

/** A contact attribute with who last wrote it — an AI agent shows "Set by {agent}" (Wati × Astra, R2.9). */
export interface ContactAttribute {
  label: string;
  value: string;
  setBy?: { name: string; isAi: boolean; at: string; sessionId?: string; actionId?: string };
}

interface ContactInfoProps {
  contact: {
    name: string;
    phoneNumber: string;
    displayName: string;
    username: string;
    source: string;
    attributes: {
      [key: string]: any;
    };
  };
  onClose?: () => void;
  isMobile?: boolean;
  /** Replaces the sample attributes with real ones, each able to show who set it. */
  attributeList?: ContactAttribute[];
  /** Tickets raised from this conversation, shown as their own section. */
  tickets?: React.ReactNode;
  ticketCount?: number;
  /** The section's plus: a ticket for the whole conversation (R2.1). */
  onNewTicket?: () => void;
}

type BackgroundImage251Props = {
  additionalClassNames?: string[];
};

function BackgroundImage251({
  children,
  additionalClassNames = [],
}: React.PropsWithChildren<BackgroundImage251Props>) {
  return (
    <div className={clsx("relative shrink-0", additionalClassNames)}>
      {children}
    </div>
  );
}

function BackgroundImage234({ children }: React.PropsWithChildren<{}>) {
  return (
    <div className="basis-0 grow min-h-px min-w-px relative shrink-0">
      {children}
    </div>
  );
}

type BackgroundImage217Props = {
  additionalClassNames?: string[];
};

function BackgroundImage217({
  children,
  additionalClassNames = [],
}: React.PropsWithChildren<BackgroundImage217Props>) {
  return (
    <div className={clsx("relative shrink-0 w-full", additionalClassNames)}>
      {children}
    </div>
  );
}

function BackgroundImage198({ children }: React.PropsWithChildren<{}>) {
  return (
    <BackgroundImage251>
      <div className="box-border content-stretch flex flex-row gap-1 items-center justify-start p-0 relative">
        {children}
      </div>
    </BackgroundImage251>
  );
}

function BackgroundImage180({ children }: React.PropsWithChildren<{}>) {
  return (
    <BackgroundImage217>
      <div className="box-border content-stretch flex flex-col gap-3 items-start justify-center p-0 relative w-full">
        {children}
      </div>
    </BackgroundImage217>
  );
}

function BackgroundImage162({ children }: React.PropsWithChildren<{}>) {
  return (
    <BackgroundImage217>
      <div className="box-border content-stretch flex flex-col gap-3 items-start justify-start p-0 relative w-full">
        {children}
      </div>
    </BackgroundImage217>
  );
}

type BackgroundImage144Props = {
  additionalClassNames?: string[];
};

function BackgroundImage144({
  children,
  additionalClassNames = [],
}: React.PropsWithChildren<BackgroundImage144Props>) {
  return (
    <div className={clsx("relative shrink-0", additionalClassNames)}>
      <div className="box-border content-stretch flex flex-row gap-1 items-center justify-center p-0 relative">
        {children}
      </div>
    </div>
  );
}

function BackgroundImage126({ children }: React.PropsWithChildren<{}>) {
  return (
    <BackgroundImage234>
      <div className="box-border content-stretch flex flex-row gap-1 items-center justify-start p-0 relative w-full">
        {children}
      </div>
    </BackgroundImage234>
  );
}

function BackgroundImage108({ children }: React.PropsWithChildren<{}>) {
  return (
    <BackgroundImage217>
      <div className="box-border content-stretch flex flex-row gap-2 items-center justify-start p-0 relative w-full">
        {children}
      </div>
    </BackgroundImage217>
  );
}

function BackgroundImage91({ children }: React.PropsWithChildren<{}>) {
  return (
    <BackgroundImage217>
      <div className="box-border content-stretch flex flex-row items-center justify-between p-0 relative w-full">
        {children}
      </div>
    </BackgroundImage217>
  );
}

function BackgroundImage75({ children }: React.PropsWithChildren<{}>) {
  return (
    <BackgroundImage251 additionalClassNames={["size-6"]}>
      <svg
        className="block size-full"
        fill="none"
        preserveAspectRatio="none"
        viewBox="0 0 24 24"
      >
        {children}
      </svg>
    </BackgroundImage251>
  );
}

function BackgroundImage60({ children }: React.PropsWithChildren<{}>) {
  return (
    <BackgroundImage251 additionalClassNames={["min-w-[100px] max-w-[140px]"]}>
      <div className="box-border content-stretch flex flex-row items-center justify-center p-0 relative w-full">
        {children}
      </div>
    </BackgroundImage251>
  );
}

type BackgroundImage45Props = {
  additionalClassNames?: string[];
};

function BackgroundImage45({
  children,
  additionalClassNames = [],
}: React.PropsWithChildren<BackgroundImage45Props>) {
  return (
    <div className={clsx("relative size-4", additionalClassNames)}>
      <svg
        className="block size-full"
        fill="none"
        preserveAspectRatio="none"
        viewBox="0 0 16 16"
      >
        {children}
      </svg>
    </div>
  );
}

function BackgroundImage30({ children }: React.PropsWithChildren<{}>) {
  return (
    <div className="relative shrink-0 w-full">
      <div className="relative size-full">{children}</div>
    </div>
  );
}

function BackgroundImage15({ children }: React.PropsWithChildren<{}>) {
  return (
    <BackgroundImage30>
      <div className="box-border content-stretch flex flex-col gap-3 items-start justify-start px-0 py-0 relative w-full">
        {children}
      </div>
    </BackgroundImage30>
  );
}

// Section divider. Runs edge to edge: the negative margins cancel the panel's
// horizontal padding.
function ContactDetailsPanelLineBackgroundImage() {
  return <div className="shrink-0 self-stretch -mx-4 h-px bg-[#9ca19d]/10" />;
}

function DropdownIcon({ isExpanded }: { isExpanded: boolean }) {
  return (
    <BackgroundImage45 additionalClassNames={["shrink-0"]}>
      <g id="Contact Details Tags Dropdown">
        <path
          d="M4 6L8 10L12 6"
          id="Vector"
          stroke="var(--stroke-0, #505451)"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          transform={isExpanded ? "rotate(180 8 8)" : ""}
        />
      </g>
    </BackgroundImage45>
  );
}

type BackgroundImageAndText3Props = {
  text: string;
  additionalClassNames?: string[];
};

function BackgroundImageAndText3({
  text,
  additionalClassNames = [],
}: BackgroundImageAndText3Props) {
  return (
    <div
      className={clsx(
        "box-border content-stretch flex flex-row items-center justify-center p-0 relative",
        additionalClassNames,
      )}
    >
      <div className="basis-0 grow leading-normal min-h-px min-w-px relative shrink-0 text-foreground break-words">
        <p>{text}</p>
      </div>
    </div>
  );
}

type BackgroundImageAndText2Props = {
  text: string;
  additionalClassNames?: string[];
};

function BackgroundImageAndText2({
  text,
  additionalClassNames = [],
}: BackgroundImageAndText2Props) {
  return (
    <div
      className={clsx(
        "box-border content-stretch flex flex-row gap-1 items-center p-0 relative",
        additionalClassNames,
      )}
    >
      <div className="leading-[0] relative shrink-0 text-foreground break-words">
        <p>{text}</p>
      </div>
    </div>
  );
}

type ContactdetailsinfosectiontextBackgroundImageAndTextProps = {
  text: string;
};

function ContactdetailsinfosectiontextBackgroundImageAndText({
  text,
}: ContactdetailsinfosectiontextBackgroundImageAndTextProps) {
  return (
    <div className="relative flex-1 min-w-0">
      <BackgroundImageAndText2
        text={text}
        additionalClassNames={["justify-start"]}
      />
    </div>
  );
}

type BackgroundImageAndText1Props = {
  text: string;
};

function BackgroundImageAndText1({ text }: BackgroundImageAndText1Props) {
  return (
    <BackgroundImage60>
      <div className="basis-0 grow leading-[0] min-h-px min-w-px relative shrink-0 text-muted-foreground break-words">
        <label className="text-sm font-normal">{text}</label>
      </div>
    </BackgroundImage60>
  );
}

type BackgroundImageAndTextProps = {
  text: string;
};

function BackgroundImageAndText({ text }: BackgroundImageAndTextProps) {
  return (
    <BackgroundImage251>
      <div className="box-border content-stretch flex flex-col items-end justify-start p-0 relative">
        <div className="leading-[0] relative shrink-0 text-foreground w-full">
          <h4 className="text-sm">{text}</h4>
        </div>
      </div>
    </BackgroundImage251>
  );
}

function Avatars() {
  return (
    <BackgroundImage251 additionalClassNames={["size-6"]}>
      <div className="absolute bottom-0 left-0 right-0 top-0">
        <svg
          className="block size-full"
          fill="none"
          preserveAspectRatio="none"
          viewBox="0 0 24 24"
        >
          <g id="Avatars">
            <path
              d={svgPaths.p311e3080}
              fill="url(#paint0_linear_25_2217)"
              id="Vector"
            />
            <path
              d={svgPaths.p3047ce80}
              fill="var(--fill-0, #07B723)"
              id="Vector_2"
            />
            <path
              d={svgPaths.p206e0f00}
              id="Vector_3"
              stroke="var(--stroke-0, #07B723)"
              strokeMiterlimit="10"
              strokeWidth="2"
            />
          </g>
          <defs>
            <linearGradient
              gradientUnits="userSpaceOnUse"
              id="paint0_linear_25_2217"
              x1="12"
              x2="12"
              y1="0"
              y2="24"
            >
              <stop stopColor="#E0FFDE" />
              <stop offset="1" stopColor="#D0DFCF" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    </BackgroundImage251>
  );
}

function ContactDetailsName({ name }: { name: string }) {
  return (
    <BackgroundImage251 additionalClassNames={["flex-1"]}>
      <div className="box-border content-stretch flex flex-col items-start justify-end p-0 relative w-full">
        <div className="leading-[0] relative shrink-0 text-foreground break-words">
          <h3>{name}</h3>
        </div>
      </div>
    </BackgroundImage251>
  );
}

function ContactDetailsIcon() {
  return (
    <BackgroundImage251>
      <div className="box-border content-stretch flex flex-row gap-[5px] items-center justify-start p-0" />
    </BackgroundImage251>
  );
}

function ContactDetailsHeaderText({ name }: { name: string }) {
  return (
    <BackgroundImage234>
      <div className="box-border content-stretch flex flex-row items-center justify-between p-0 relative w-full">
        <ContactDetailsName name={name} />
        <ContactDetailsIcon />
      </div>
    </BackgroundImage234>
  );
}

function ContactDetailsHeaderTextContainer({ name }: { name: string }) {
  return (
    <BackgroundImage234>
      <div className="box-border content-stretch flex flex-row gap-2 items-center justify-start p-0 relative w-full">
        <ContactDetailsHeaderText name={name} />
      </div>
    </BackgroundImage234>
  );
}

function ContactDetailsHeaderContainer({ name }: { name: string }) {
  return (
    <BackgroundImage108>
      <Avatars />
      <ContactDetailsHeaderTextContainer name={name} />
    </BackgroundImage108>
  );
}

function ContactDetailsHeader({ name }: { name: string }) {
  return (
    <BackgroundImage30>
      <div className="box-border content-stretch flex flex-col gap-2.5 items-start justify-start px-0 py-px relative w-full">
        <ContactDetailsHeaderContainer name={name} />
      </div>
    </BackgroundImage30>
  );
}

function Contact() {
  return (
    <BackgroundImage75>
      <g id="Contact">
        <path
          d={svgPaths.p25b19600}
          fill="var(--fill-0, #848A86)"
          id="Vector"
        />
      </g>
    </BackgroundImage75>
  );
}

function ContactDetailsInfoTextContainer() {
  return (
    <BackgroundImage126>
      <Contact />
      <BackgroundImageAndText text="Contact info" />
    </BackgroundImage126>
  );
}

function ContactDetailsInfoHeader({ 
  isExpanded, 
  onToggle 
}: { 
  isExpanded: boolean; 
  onToggle: () => void; 
}) {
  return (
    <BackgroundImage91>
      <ContactDetailsInfoTextContainer />
      <div className="flex items-center justify-center relative shrink-0 cursor-pointer" onClick={onToggle}>
        <DropdownIcon isExpanded={isExpanded} />
      </div>
    </BackgroundImage91>
  );
}

function Flag() {
  return (
    <div
      className="bg-[50%_50%] bg-cover bg-no-repeat overflow-clip relative rounded-[20px] shrink-0 size-3"
      data-name="flag"
      style={{ backgroundImage: `url('${imgFlag}')` }}
    >
      <div className="absolute leading-[0] left-[-2px] text-[#bfbfbf] text-[16.5px] text-left top-8 w-[246px]">
        <p className="text-xs">(+1)</p>
      </div>
    </div>
  );
}

function Copy({ onCopy }: { onCopy: () => void }) {
  return (
    <BackgroundImage45 additionalClassNames={["shrink-0"]}>
      <g id="Copy" className="cursor-pointer" onClick={onCopy}>
        <path d={svgPaths.p15722080} fill="var(--fill-0, #848A86)" id="Shape" />
      </g>
    </BackgroundImage45>
  );
}

function Button({ onCopy }: { onCopy: () => void }) {
  return (
    <BackgroundImage144 additionalClassNames={["rounded-lg"]}>
      <Copy onCopy={onCopy} />
    </BackgroundImage144>
  );
}

function ContactDetailsInfoSectionText3({ phoneNumber }: { phoneNumber: string }) {
  const copyToClipboard = () => {
    navigator.clipboard.writeText(phoneNumber);
  };

  return (
    <div className="flex items-center gap-1 flex-1 min-w-0">
      <Flag />
      <div className="leading-[0] relative flex-1 min-w-0 text-foreground break-words">
        <p>{phoneNumber}</p>
      </div>
      <Button onCopy={copyToClipboard} />
    </div>
  );
}

function Parameter({ phoneNumber }: { phoneNumber: string }) {
  return (
    <BackgroundImage108>
      <BackgroundImageAndText1 text="Phone Number" />
      <ContactDetailsInfoSectionText3 phoneNumber={phoneNumber} />
    </BackgroundImage108>
  );
}

function ContactDetailsInfoSectionTextContainer({ phoneNumber }: { phoneNumber: string }) {
  return (
    <BackgroundImage162>
      <Parameter phoneNumber={phoneNumber} />
    </BackgroundImage162>
  );
}

function ContactDetailsInfoSectionContainer({ phoneNumber }: { phoneNumber: string }) {
  return (
    <BackgroundImage162>
      <ContactDetailsInfoSectionTextContainer phoneNumber={phoneNumber} />
    </BackgroundImage162>
  );
}

function ContactDetailsInfoSection({ phoneNumber }: { phoneNumber: string }) {
  return (
    <BackgroundImage162>
      <ContactDetailsInfoSectionContainer phoneNumber={phoneNumber} />
    </BackgroundImage162>
  );
}

function Parameter1({ displayName }: { displayName: string }) {
  return (
    <BackgroundImage108>
      <BackgroundImageAndText1 text="Display name" />
      <ContactdetailsinfosectiontextBackgroundImageAndText text={displayName} />
    </BackgroundImage108>
  );
}

function ContactDetailsInfoSectionTextContainer2({ displayName }: { displayName: string }) {
  return (
    <BackgroundImage162>
      <Parameter1 displayName={displayName} />
    </BackgroundImage162>
  );
}

function ContactDetailsInfoSectionContainer2({ displayName }: { displayName: string }) {
  return (
    <BackgroundImage162>
      <ContactDetailsInfoSectionTextContainer2 displayName={displayName} />
    </BackgroundImage162>
  );
}

function ContactDetailsInfoSection2({ displayName }: { displayName: string }) {
  return (
    <BackgroundImage162>
      <ContactDetailsInfoSectionContainer2 displayName={displayName} />
    </BackgroundImage162>
  );
}

function Parameter2({ username }: { username: string }) {
  return (
    <BackgroundImage108>
      <BackgroundImageAndText1 text="Username" />
      <ContactdetailsinfosectiontextBackgroundImageAndText text={username} />
    </BackgroundImage108>
  );
}

function ContactDetailsInfoSectionTextContainer3({ username }: { username: string }) {
  return (
    <BackgroundImage162>
      <Parameter2 username={username} />
    </BackgroundImage162>
  );
}

function ContactDetailsInfoSectionContainer3({ username }: { username: string }) {
  return (
    <BackgroundImage162>
      <ContactDetailsInfoSectionTextContainer3 username={username} />
    </BackgroundImage162>
  );
}

function ContactDetailsInfoSection3({ username }: { username: string }) {
  return (
    <BackgroundImage162>
      <ContactDetailsInfoSectionContainer3 username={username} />
    </BackgroundImage162>
  );
}

function ContactDetailsInfoSectionText16({ source }: { source: string }) {
  return (
    <BackgroundImage251 additionalClassNames={["flex-1", "min-w-0"]}>
      <BackgroundImageAndText3
        text={source}
        additionalClassNames={["gap-1", "w-full"]}
      />
    </BackgroundImage251>
  );
}

function Parameter3({ source }: { source: string }) {
  return (
    <BackgroundImage108>
      <BackgroundImageAndText1 text="Source" />
      <ContactDetailsInfoSectionText16 source={source} />
    </BackgroundImage108>
  );
}

function ContactDetailsInfoSectionTextContainer4({ source }: { source: string }) {
  return (
    <BackgroundImage162>
      <Parameter3 source={source} />
    </BackgroundImage162>
  );
}

function ContactDetailsInfoSectionContainer4({ source }: { source: string }) {
  return (
    <BackgroundImage162>
      <ContactDetailsInfoSectionTextContainer4 source={source} />
    </BackgroundImage162>
  );
}

function ContactDetailsInfoSection4({ source }: { source: string }) {
  return (
    <BackgroundImage162>
      <ContactDetailsInfoSectionContainer4 source={source} />
    </BackgroundImage162>
  );
}

function ContactDetailsInfo({ 
  contact, 
  isExpanded, 
  onToggle 
}: { 
  contact: ContactInfoProps['contact']; 
  isExpanded: boolean; 
  onToggle: () => void; 
}) {
  return (
    <BackgroundImage180>
      <ContactDetailsInfoHeader isExpanded={isExpanded} onToggle={onToggle} />
      {isExpanded && (
        <>
          <ContactDetailsInfoSection phoneNumber={contact.phoneNumber} />
          <ContactDetailsInfoSection2 displayName={contact.displayName} />
          <ContactDetailsInfoSection3 username={contact.username} />
          <ContactDetailsInfoSection4 source={contact.source} />
        </>
      )}
    </BackgroundImage180>
  );
}

function ContactDetailsInfoContainer({ 
  contact, 
  isExpanded, 
  onToggle 
}: { 
  contact: ContactInfoProps['contact']; 
  isExpanded: boolean; 
  onToggle: () => void; 
}) {
  return (
    <BackgroundImage15>
      <ContactDetailsInfo contact={contact} isExpanded={isExpanded} onToggle={onToggle} />
    </BackgroundImage15>
  );
}

function AddressBook() {
  return (
    <BackgroundImage75>
      <g id="Address Book">
        <path
          d={svgPaths.p1a037180}
          fill="var(--fill-0, #848A86)"
          id="Vector"
        />
      </g>
    </BackgroundImage75>
  );
}

function ContactDetailsAttributesTextContainer() {
  return (
    <BackgroundImage126>
      <AddressBook />
      <BackgroundImageAndText text="Contact Attributes" />
    </BackgroundImage126>
  );
}

function ContactDetailsAttributesActions({ 
  isExpanded, 
  onToggle 
}: { 
  isExpanded: boolean; 
  onToggle: () => void; 
}) {
  return (
    <BackgroundImage251>
      <div className="box-border content-stretch flex flex-row gap-2 items-center justify-start p-0 relative cursor-pointer" onClick={onToggle}>
        <DropdownIcon isExpanded={isExpanded} />
      </div>
    </BackgroundImage251>
  );
}

function ContactDetailsAttributesHeader({ 
  isExpanded, 
  onToggle 
}: { 
  isExpanded: boolean; 
  onToggle: () => void; 
}) {
  return (
    <BackgroundImage91>
      <ContactDetailsAttributesTextContainer />
      <ContactDetailsAttributesActions isExpanded={isExpanded} onToggle={onToggle} />
    </BackgroundImage91>
  );
}

function ContactDetailsAttributesItemTextContainer() {
  return (
    <BackgroundImage198>
      <BackgroundImageAndText1 text="tracking_url" />
    </BackgroundImage198>
  );
}

function ContactDetailsAttributesItemText3() {
  return (
    <BackgroundImage234>
      <BackgroundImageAndText3
        text="www.thisisit.com/tac..."
        additionalClassNames={["gap-2.5", "w-full"]}
      />
    </BackgroundImage234>
  );
}

function Parameter4() {
  return (
    <BackgroundImage108>
      <ContactDetailsAttributesItemTextContainer />
      <ContactDetailsAttributesItemText3 />
    </BackgroundImage108>
  );
}

function ContactDetailsAttributesItem() {
  return (
    <BackgroundImage162>
      <Parameter4 />
    </BackgroundImage162>
  );
}

function ContactDetailsAttributesItemText7() {
  return (
    <BackgroundImage60>
      <div className="basis-0 grow leading-[0] min-h-px min-w-px relative shrink-0 text-muted-foreground break-words">
        <label className="text-sm">discount_code</label>
      </div>
    </BackgroundImage60>
  );
}

function ContactDetailsAttributesItemText6() {
  return (
    <BackgroundImage198>
      <ContactDetailsAttributesItemText7 />
    </BackgroundImage198>
  );
}

function ContactDetailsAttributesItemText10() {
  return (
    <div
      className="relative flex-1 min-w-0"
      data-name="Contact Details Attributes Item Text 10"
    >
      <BackgroundImageAndText2
        text="HOLIDAY"
        additionalClassNames={["justify-start"]}
      />
    </div>
  );
}

function ContactDetailsAttributesItemText9() {
  return (
    <BackgroundImage234>
      <div className="box-border content-stretch flex flex-row gap-2.5 items-center justify-start p-0 relative w-full">
        <ContactDetailsAttributesItemText10 />
      </div>
    </BackgroundImage234>
  );
}

function Parameter5() {
  return (
    <BackgroundImage108>
      <ContactDetailsAttributesItemText6 />
      <ContactDetailsAttributesItemText9 />
    </BackgroundImage108>
  );
}

function ContactDetailsAttributesItemText5() {
  return (
    <BackgroundImage162>
      <Parameter5 />
    </BackgroundImage162>
  );
}

function ContactDetailsAttributesList() {
  return (
    <BackgroundImage162>
      <ContactDetailsAttributesItem />
      <ContactDetailsAttributesItemText5 />
    </BackgroundImage162>
  );
}

/** Opens the AI activity at the action that wrote this attribute, in the thread. */
function showInConversation(sessionId: string, actionId?: string) {
  window.dispatchEvent(new CustomEvent('ai-activity-open', { detail: { sessionId, actionId } }));
  setTimeout(() => document.getElementById(`ai-activity-${sessionId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
}

/** A tiny Astra mark beside a value an agent wrote; hover says who and when. */
function AiSetMark({ setBy, label }: { setBy: NonNullable<ContactAttribute['setBy']>; label: string }) {
  const sessionId = setBy.sessionId;
  return (
    <HoverCard openDelay={150} closeDelay={100}>
      <HoverCardTrigger asChild>
        <button
          type="button"
          aria-label={`${label} set by ${setBy.name} at ${setBy.at}`}
          onClick={sessionId ? () => showInConversation(sessionId, setBy.actionId) : undefined}
          className="inline-flex shrink-0 items-center justify-center size-[16px] rounded-[4px] hover:bg-[#eef4fd]"
        >
          <AstraLogo className="size-[11px]" variant="brand" />
        </button>
      </HoverCardTrigger>
      <HoverCardContent side="left" align="start" className="w-auto max-w-[240px] p-[10px] rounded-[8px]">
        <p className="flex items-center gap-[6px] text-[12px] leading-[16px] text-[#1b1d1c]">
          <AstraLogo className="size-[12px]" variant="brand" />
          <span>Set by <span className="font-medium">{setBy.name}</span> · {setBy.at}</span>
        </p>
        {sessionId && (
          <button
            type="button"
            onClick={() => showInConversation(sessionId, setBy.actionId)}
            className="mt-[6px] text-[12px] leading-[16px] text-[#1b74e3] hover:underline text-left"
          >
            View in conversation
          </button>
        )}
      </HoverCardContent>
    </HoverCard>
  );
}

function AttributeRows({ items }: { items: ContactAttribute[] }) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">No attributes yet</p>;
  return (
    <div className="flex flex-col gap-3 w-full">
      {items.map((a) => (
        <div key={a.label} className="flex gap-2 w-full">
          <label className="w-[110px] shrink-0 text-sm text-muted-foreground break-words">{a.label}</label>
          {/* The mark flows inline after the value, so it sits on the value's last line. */}
          <p className="min-w-0 flex-1 text-sm text-foreground break-words">
            {a.value}
            {a.setBy?.isAi && <span className="ml-[6px] inline-flex align-[-1px]"><AiSetMark setBy={a.setBy} label={a.label} /></span>}
          </p>
        </div>
      ))}
    </div>
  );
}

function ContactDetailsAttributes({ 
  isExpanded, 
  onToggle,
  attributeList,
}: { 
  isExpanded: boolean; 
  onToggle: () => void; 
  attributeList?: ContactAttribute[];
}) {
  return (
    <BackgroundImage180>
      <ContactDetailsAttributesHeader isExpanded={isExpanded} onToggle={onToggle} />
      {isExpanded && (attributeList ? <AttributeRows items={attributeList} /> : <ContactDetailsAttributesList />)}
    </BackgroundImage180>
  );
}

function ContactDetailsAttributesContainer({ 
  isExpanded, 
  onToggle,
  attributeList,
}: { 
  isExpanded: boolean; 
  onToggle: () => void; 
  attributeList?: ContactAttribute[];
}) {
  return (
    <BackgroundImage15>
      <ContactDetailsAttributes isExpanded={isExpanded} onToggle={onToggle} attributeList={attributeList} />
    </BackgroundImage15>
  );
}

function PriceTag() {
  return (
    <BackgroundImage75>
      <g id="Price Tag">
        <path
          d={svgPaths.p23ea5a00}
          fill="var(--fill-0, #848A86)"
          id="Vector"
        />
      </g>
    </BackgroundImage75>
  );
}

function ContactDetailsTagsTextContainer() {
  return (
    <BackgroundImage126>
      <PriceTag />
      <BackgroundImageAndText text="Tags" />
    </BackgroundImage126>
  );
}

function ContactDetailsTagsHeader({ 
  isExpanded, 
  onToggle 
}: { 
  isExpanded: boolean; 
  onToggle: () => void; 
}) {
  return (
    <BackgroundImage91>
      <ContactDetailsTagsTextContainer />
      <div className="cursor-pointer" onClick={onToggle}>
        <DropdownIcon isExpanded={isExpanded} />
      </div>
    </BackgroundImage91>
  );
}

function ContactDetailsTags({ 
  isExpanded, 
  onToggle 
}: { 
  isExpanded: boolean; 
  onToggle: () => void; 
}) {
  return (
    <BackgroundImage180>
      <ContactDetailsTagsHeader isExpanded={isExpanded} onToggle={onToggle} />
    </BackgroundImage180>
  );
}

function ContactDetailsTagsContainer({ 
  isExpanded, 
  onToggle 
}: { 
  isExpanded: boolean; 
  onToggle: () => void; 
}) {
  return (
    <BackgroundImage15>
      <ContactDetailsTags isExpanded={isExpanded} onToggle={onToggle} />
    </BackgroundImage15>
  );
}

function Task() {
  return (
    <BackgroundImage75>
      <g id="Task">
        <path
          d={svgPaths.p29de3cc0}
          fill="var(--fill-0, #848A86)"
          id="Vector"
        />
      </g>
    </BackgroundImage75>
  );
}

function ContactDetailsNotesTextContainer() {
  return (
    <BackgroundImage126>
      <Task />
      <BackgroundImageAndText text="Notes" />
    </BackgroundImage126>
  );
}

function ContactDetailsNotesHeader({ 
  isExpanded, 
  onToggle 
}: { 
  isExpanded: boolean; 
  onToggle: () => void; 
}) {
  return (
    <BackgroundImage217>
      <div className="[flex-flow:wrap] box-border content-center flex gap-4 items-center justify-between p-0 relative w-full">
        <ContactDetailsNotesTextContainer />
        <div className="cursor-pointer" onClick={onToggle}>
          <DropdownIcon isExpanded={isExpanded} />
        </div>
      </div>
    </BackgroundImage217>
  );
}

function ContactDetailsNotes({ 
  isExpanded, 
  onToggle 
}: { 
  isExpanded: boolean; 
  onToggle: () => void; 
}) {
  return (
    <BackgroundImage180>
      <ContactDetailsNotesHeader isExpanded={isExpanded} onToggle={onToggle} />
    </BackgroundImage180>
  );
}

function ContactDetailsNotesContainer({ 
  isExpanded, 
  onToggle 
}: { 
  isExpanded: boolean; 
  onToggle: () => void; 
}) {
  return (
    <BackgroundImage15>
      <ContactDetailsNotes isExpanded={isExpanded} onToggle={onToggle} />
    </BackgroundImage15>
  );
}

export function ContactInfo({ contact, onClose, isMobile = false, attributeList, tickets, ticketCount = 0, onNewTicket }: ContactInfoProps) {
  const [isTicketsExpanded, setIsTicketsExpanded] = useState(true);
  const [isContactInfoExpanded, setIsContactInfoExpanded] = useState(true);
  const [isAttributesExpanded, setIsAttributesExpanded] = useState(true);
  const [isTagsExpanded, setIsTagsExpanded] = useState(false);
  const [isNotesExpanded, setIsNotesExpanded] = useState(false);

  return (
    <div
      className="bg-[#ffffff] relative size-full"
      data-name="Contact Details Panel"
    >
      <div className="absolute border-[#e7e9e8] border-[0px_0px_0px_1px] border-solid bottom-0 left-[-1px] pointer-events-none right-0 top-0" />
      <div className="relative size-full">
        <div className="box-border content-stretch flex flex-col gap-4 items-start justify-start px-4 pb-3 relative size-full">
          {/* 56px header — its bottom line continues across every column */}
          <div className="-mx-4 px-4 h-[56px] shrink-0 self-stretch flex items-center border-b border-[#e7e9e8]">
            <ContactDetailsHeader name={contact.name} />
          </div>
          <ContactDetailsInfoContainer 
            contact={contact} 
            isExpanded={isContactInfoExpanded} 
            onToggle={() => setIsContactInfoExpanded(!isContactInfoExpanded)} 
          />
          <ContactDetailsPanelLineBackgroundImage />
          {tickets !== undefined && <>
            <div className="self-stretch flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setIsTicketsExpanded(!isTicketsExpanded)} className="flex flex-1 items-center gap-2 text-left">
                  <TicketIcon className="size-5 shrink-0 text-[#848a86]" strokeWidth={1.5} />
                  <h4 className="flex-1 text-sm text-foreground">Tickets{ticketCount > 0 && <span className="ml-1 text-muted-foreground">{ticketCount}</span>}</h4>
                </button>
                {onNewTicket && (
                  <button type="button" onClick={onNewTicket} aria-label="New ticket" title="New ticket" className="rounded-[4px] p-[2px] text-[#505451] hover:bg-[#f6f7f6]">
                    <Plus className="size-4" />
                  </button>
                )}
                <button type="button" onClick={() => setIsTicketsExpanded(!isTicketsExpanded)} aria-label={isTicketsExpanded ? 'Collapse tickets' : 'Expand tickets'}>
                  <DropdownIcon isExpanded={isTicketsExpanded} />
                </button>
              </div>
              {isTicketsExpanded && tickets}
            </div>
            <ContactDetailsPanelLineBackgroundImage />
          </>}
          <ContactDetailsAttributesContainer 
            isExpanded={isAttributesExpanded} 
            onToggle={() => setIsAttributesExpanded(!isAttributesExpanded)} 
            attributeList={attributeList}
          />
          <ContactDetailsPanelLineBackgroundImage />
          <ContactDetailsTagsContainer 
            isExpanded={isTagsExpanded} 
            onToggle={() => setIsTagsExpanded(!isTagsExpanded)} 
          />
          <ContactDetailsPanelLineBackgroundImage />
          <ContactDetailsNotesContainer 
            isExpanded={isNotesExpanded} 
            onToggle={() => setIsNotesExpanded(!isNotesExpanded)} 
          />
        </div>
      </div>
    </div>
  );
}