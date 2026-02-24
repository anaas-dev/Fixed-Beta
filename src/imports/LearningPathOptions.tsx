import svgPaths from "./svg-kty303wwa4";
import clsx from "clsx";
type ContainerBackgroundImageProps = {
  additionalClassNames?: string;
};

function ContainerBackgroundImage({ children, additionalClassNames = "" }: React.PropsWithChildren<ContainerBackgroundImageProps>) {
  return (
    <div style={{ backgroundImage: "linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)" }} className={clsx("absolute border border-[rgba(255,255,255,0.1)] border-solid overflow-clip rounded-[16px] size-[164px]", additionalClassNames)}>
      {children}
    </div>
  );
}
type BackgroundImage4Props = {
  additionalClassNames?: string;
};

function BackgroundImage4({ children, additionalClassNames = "" }: React.PropsWithChildren<BackgroundImage4Props>) {
  return (
    <div className={additionalClassNames}>
      <div className="content-stretch flex gap-[12px] items-center overflow-clip px-[17px] py-px relative rounded-[inherit] size-full">{children}</div>
      <div aria-hidden="true" className="absolute border border-[rgba(255,255,255,0.05)] border-solid inset-0 pointer-events-none rounded-[14px]" />
    </div>
  );
}
type BackgroundImage3Props = {
  additionalClassNames?: string;
};

function BackgroundImage3({ children, additionalClassNames = "" }: React.PropsWithChildren<BackgroundImage3Props>) {
  return <BackgroundImage4 additionalClassNames={clsx("absolute bg-[rgba(255,255,255,0.05)] h-[54px] rounded-[14px] top-[69px]", additionalClassNames)}>{children}</BackgroundImage4>;
}
type DraggableToolboxItemBackgroundImageProps = {
  additionalClassNames?: string;
};

function DraggableToolboxItemBackgroundImage({ children, additionalClassNames = "" }: React.PropsWithChildren<DraggableToolboxItemBackgroundImageProps>) {
  return <BackgroundImage4 additionalClassNames={clsx("absolute bg-[rgba(255,255,255,0.05)] h-[57px] rounded-[14px] top-0", additionalClassNames)}>{children}</BackgroundImage4>;
}

function BackgroundImage2({ children }: React.PropsWithChildren<{}>) {
  return (
    <div className="basis-0 grow h-[31px] min-h-px min-w-px relative shrink-0">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex flex-col items-start relative size-full">{children}</div>
    </div>
  );
}
type BackgroundImage1Props = {
  additionalClassNames?: string;
};

function BackgroundImage1({ children, additionalClassNames = "" }: React.PropsWithChildren<BackgroundImage1Props>) {
  return (
    <div className={clsx("basis-0 grow min-h-px min-w-px relative shrink-0", additionalClassNames)}>
      <div className="bg-clip-padding border-0 border-[transparent] border-solid relative size-full">{children}</div>
    </div>
  );
}
type BackgroundImageProps = {
  additionalClassNames?: string;
};

function BackgroundImage({ children, additionalClassNames = "" }: React.PropsWithChildren<BackgroundImageProps>) {
  return (
    <div className={clsx("basis-0 grow min-h-px min-w-px relative shrink-0", additionalClassNames)}>
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex items-start relative size-full">{children}</div>
    </div>
  );
}

function IconBackgroundImage1({ children }: React.PropsWithChildren<{}>) {
  return (
    <div className="relative shrink-0 size-[16px]">
      <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 16 16">
        <g id="Icon">{children}</g>
      </svg>
    </div>
  );
}
type TextBackgroundImageAndText7Props = {
  text: string;
};

function TextBackgroundImageAndText7({ text }: TextBackgroundImageAndText7Props) {
  return (
    <BackgroundImage additionalClassNames="h-[16px]">
      <p className="font-['Inter:Medium',sans-serif] font-medium leading-[16px] not-italic relative shrink-0 text-[12px] text-[rgba(255,255,255,0.7)] text-nowrap">{text}</p>
    </BackgroundImage>
  );
}
type TextBackgroundImageAndText6Props = {
  text: string;
};

function TextBackgroundImageAndText6({ text }: TextBackgroundImageAndText6Props) {
  return (
    <div className="h-[15px] relative shrink-0 w-[78.656px]">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid relative size-full">
        <p className="absolute font-['Inter:Semi_Bold',sans-serif] font-semibold leading-[15px] left-0 not-italic text-[10px] text-[rgba(218,178,255,0.5)] text-nowrap top-0 tracking-[0.6172px] uppercase">{text}</p>
      </div>
    </div>
  );
}
type TextBackgroundImageAndText5Props = {
  text: string;
};

function TextBackgroundImageAndText5({ text }: TextBackgroundImageAndText5Props) {
  return (
    <BackgroundImage additionalClassNames="w-[78.656px]">
      <p className="basis-0 font-['Inter:Medium',sans-serif] font-medium grow leading-[16px] min-h-px min-w-px not-italic relative shrink-0 text-[12px] text-[rgba(255,255,255,0.7)]">{text}</p>
    </BackgroundImage>
  );
}
type TextBackgroundImageAndText4Props = {
  text: string;
};

function TextBackgroundImageAndText4({ text }: TextBackgroundImageAndText4Props) {
  return (
    <div className="h-[28px] relative shrink-0 w-[25px]">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid relative size-full">
        <p className="absolute font-['Inter:Regular',sans-serif] font-normal leading-[28px] left-0 not-italic text-[20px] text-nowrap text-white top-0 tracking-[-0.4492px]">{text}</p>
      </div>
    </div>
  );
}
type TextBackgroundImageAndText3Props = {
  text: string;
  additionalClassNames?: string;
};

function TextBackgroundImageAndText3({ text, additionalClassNames = "" }: TextBackgroundImageAndText3Props) {
  return (
    <div className={clsx("absolute content-stretch flex h-[17px] items-start top-[4px]", additionalClassNames)}>
      <p className="font-['Inter:Medium_Italic',sans-serif] font-medium italic leading-[20px] relative shrink-0 text-[14px] text-[rgba(255,255,255,0.4)] text-center text-nowrap tracking-[0.5496px]">{text}</p>
    </div>
  );
}
type VectorBackgroundImageProps = {
  additionalClassNames?: string;
};

function VectorBackgroundImage({ additionalClassNames = "" }: VectorBackgroundImageProps) {
  return (
    <div className={clsx("absolute", additionalClassNames)}>
      <div className="absolute inset-[-16.67%_-0.5px]">
        <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 1 4">
          <path d="M0.5 0.5V3.5" id="Vector" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.5" />
        </svg>
      </div>
    </div>
  );
}

function IconBackgroundImage() {
  return (
    <div className="h-[12px] overflow-clip relative shrink-0 w-full">
      <div className="absolute bottom-3/4 left-[12.5%] right-[12.5%] top-1/4" data-name="Vector">
        <div className="absolute inset-[-0.5px_-5.56%]">
          <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 10 1">
            <path d="M0.5 0.5H9.5" id="Vector" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.5" />
          </svg>
        </div>
      </div>
      <div className="absolute bottom-[8.33%] left-[20.83%] right-[20.83%] top-1/4" data-name="Vector">
        <div className="absolute inset-[-6.25%_-7.14%]">
          <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 8 9">
            <path d={svgPaths.p1aa5b500} id="Vector" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.5" />
          </svg>
        </div>
      </div>
      <div className="absolute bottom-3/4 left-[33.33%] right-[33.33%] top-[8.33%]" data-name="Vector">
        <div className="absolute inset-[-25%_-12.5%]">
          <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 5 3">
            <path d={svgPaths.p16eb4200} id="Vector" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.5" />
          </svg>
        </div>
      </div>
      <VectorBackgroundImage additionalClassNames="inset-[45.83%_58.33%_29.17%_41.67%]" />
      <VectorBackgroundImage additionalClassNames="inset-[45.83%_41.67%_29.17%_58.33%]" />
    </div>
  );
}
type TextBackgroundImageAndText2Props = {
  text: string;
  additionalClassNames?: string;
};

function TextBackgroundImageAndText2({ text, additionalClassNames = "" }: TextBackgroundImageAndText2Props) {
  return (
    <div className={clsx("absolute h-[15px] top-[139px]", additionalClassNames)}>
      <p className="absolute font-['Inter:Regular',sans-serif] font-normal leading-[15px] left-0 not-italic text-[10px] text-[rgba(255,255,255,0.3)] text-nowrap top-0 tracking-[0.6172px] uppercase">{text}</p>
    </div>
  );
}
type TextBackgroundImageAndText1Props = {
  text: string;
  additionalClassNames?: string;
};

function TextBackgroundImageAndText1({ text, additionalClassNames = "" }: TextBackgroundImageAndText1Props) {
  return (
    <div className={clsx("absolute content-stretch flex h-[16px] items-start overflow-clip top-[99px]", additionalClassNames)}>
      <p className="font-['Inter:Medium',sans-serif] font-medium leading-[16px] not-italic relative shrink-0 text-[12px] text-[rgba(255,255,255,0.9)] text-center text-nowrap">{text}</p>
    </div>
  );
}
type TextBackgroundImageAndTextProps = {
  text: string;
};

function TextBackgroundImageAndText({ text }: TextBackgroundImageAndTextProps) {
  return (
    <div className="absolute h-[40px] left-[60.5px] shadow-[0px_4px_8px_0px_rgba(0,0,0,0.15)] top-[47px] w-[41px]">
      <p className="absolute font-['Inter:Regular',sans-serif] font-normal leading-[40px] left-0 not-italic text-[36px] text-nowrap text-white top-0 tracking-[0.3691px]">{text}</p>
    </div>
  );
}

function Icon() {
  return (
    <div className="h-[24px] overflow-clip relative shrink-0 w-full" data-name="Icon">
      <div className="absolute bottom-1/4 left-[37.5%] right-[37.5%] top-1/4" data-name="Vector">
        <div className="absolute inset-[-8.33%_-16.67%]">
          <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 8 14">
            <path d="M7 13L1 7L7 1" id="Vector" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.7" strokeWidth="2" />
          </svg>
        </div>
      </div>
    </div>
  );
}

function Button() {
  return (
    <div className="relative shrink-0 size-[24px]" data-name="Button">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex flex-col items-start relative size-full">
        <Icon />
      </div>
    </div>
  );
}

function Heading() {
  return (
    <BackgroundImage1 additionalClassNames="h-[32px]">
      <p className="absolute font-['Inter:Light',sans-serif] font-light leading-[32px] left-0 not-italic text-[24px] text-nowrap text-white top-0 tracking-[0.6703px]">My learning path</p>
    </BackgroundImage1>
  );
}

function Container() {
  return (
    <div className="h-[32px] relative shrink-0 w-[210.563px]" data-name="Container">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex gap-[8px] items-center relative size-full">
        <Button />
        <Heading />
      </div>
    </div>
  );
}

function Icon1() {
  return (
    <IconBackgroundImage1>
      <path d={svgPaths.p3a151200} id="Vector" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.33333" />
      <path d={svgPaths.p1811de30} id="Vector_2" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.33333" />
    </IconBackgroundImage1>
  );
}

function Text() {
  return (
    <BackgroundImage1 additionalClassNames="h-[20px]">
      <p className="absolute font-['Inter:Medium',sans-serif] font-medium leading-[20px] left-[40.01px] not-italic text-[14px] text-center text-nowrap text-white top-0 tracking-[-0.1504px] translate-x-[-50%]">Home (Talk)</p>
    </BackgroundImage1>
  );
}

function Button1() {
  return (
    <div className="bg-[#9810fa] h-[36px] relative rounded-[33554428px] shadow-[0px_10px_15px_-3px_rgba(89,22,139,0.5),0px_4px_6px_-4px_rgba(89,22,139,0.5)] shrink-0 w-[152.031px]" data-name="Button">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex gap-[8px] items-center px-[24px] py-0 relative size-full">
        <Icon1 />
        <Text />
      </div>
    </div>
  );
}

function Icon2() {
  return (
    <IconBackgroundImage1>
      <path d="M10.6667 4L13.3333 13.3333" id="Vector" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.6" strokeWidth="1.33333" />
      <path d="M8 4V13.3333" id="Vector_2" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.6" strokeWidth="1.33333" />
      <path d="M5.33333 5.33333V13.3333" id="Vector_3" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.6" strokeWidth="1.33333" />
      <path d="M2.66667 2.66667V13.3333" id="Vector_4" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.6" strokeWidth="1.33333" />
    </IconBackgroundImage1>
  );
}

function Text1() {
  return (
    <BackgroundImage1 additionalClassNames="h-[20px]">
      <p className="absolute font-['Inter:Medium',sans-serif] font-medium leading-[20px] left-[49.5px] not-italic text-[14px] text-[rgba(255,255,255,0.6)] text-center text-nowrap top-0 tracking-[-0.1504px] translate-x-[-50%]">Library (Silent)</p>
    </BackgroundImage1>
  );
}

function Button2() {
  return (
    <div className="basis-0 grow h-[36px] min-h-px min-w-px relative rounded-[33554428px] shrink-0" data-name="Button">
      <div className="flex flex-row items-center size-full">
        <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex gap-[8px] items-center px-[24px] py-0 relative size-full">
          <Icon2 />
          <Text1 />
        </div>
      </div>
    </div>
  );
}

function Container1() {
  return (
    <div className="bg-[rgba(255,255,255,0.1)] h-[46px] relative rounded-[33554428px] shrink-0 w-[332.359px]" data-name="Container">
      <div aria-hidden="true" className="absolute border border-[rgba(255,255,255,0.1)] border-solid inset-0 pointer-events-none rounded-[33554428px]" />
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex items-center px-[5px] py-px relative size-full">
        <Button1 />
        <Button2 />
      </div>
    </div>
  );
}

function Header() {
  return (
    <div className="content-stretch flex h-[46px] items-center justify-between relative shrink-0 w-full" data-name="Header">
      <Container />
    </div>
  );
}

function Container2() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[212px] top-[-29px] w-0" data-name="Container" />;
}

function Text2() {
  return (
    <div className="absolute content-stretch flex h-[17px] items-start left-[85.68px] top-[4px] w-[8.631px]" data-name="Text">
      <p className="basis-0 font-['Inter:Medium_Italic',sans-serif] font-medium grow italic leading-[20px] min-h-px min-w-px relative shrink-0 text-[14px] text-[rgba(255,255,255,0.4)] text-center tracking-[0.5496px]">L</p>
    </div>
  );
}

function Button3() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container3() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-0 top-0">
      <TextBackgroundImageAndText text="🎥" />
      <TextBackgroundImageAndText1 text="Video" additionalClassNames="left-[64.44px] w-[33.109px]" />
      <TextBackgroundImageAndText2 text="passive" additionalClassNames="left-[58.45px] w-[45.094px]" />
      <Button3 />
    </ContainerBackgroundImage>
  );
}

function Button4() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container4() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-0 top-[180px]">
      <TextBackgroundImageAndText text="👁️" />
      <TextBackgroundImageAndText1 text="Course View" additionalClassNames="left-[44.81px] w-[72.375px]" />
      <TextBackgroundImageAndText2 text="passive" additionalClassNames="left-[58.45px] w-[45.094px]" />
      <Button4 />
    </ContainerBackgroundImage>
  );
}

function Button5() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container5() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-0 top-[360px]">
      <TextBackgroundImageAndText text="👤" />
      <TextBackgroundImageAndText1 text="Avatar" additionalClassNames="left-[62.56px] w-[36.859px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button5 />
    </ContainerBackgroundImage>
  );
}

function Container6() {
  return (
    <div className="absolute h-[524px] left-[8px] top-[56px] w-[164px]" data-name="Container">
      <Container3 />
      <Container4 />
      <Container5 />
    </div>
  );
}

function DroppableStageColumn() {
  return (
    <div className="absolute h-[580px] left-[24px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <Text2 />
      <Container6 />
    </div>
  );
}

function Container7() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container2 />
      <DroppableStageColumn />
    </div>
  );
}

function Container8() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[408px] top-[-29px] w-0" data-name="Container" />;
}

function Button6() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container9() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="🪧" />
      <TextBackgroundImageAndText1 text="Flashcards" additionalClassNames="left-[49.58px] w-[62.828px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button6 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn1() {
  return (
    <div className="absolute h-[580px] left-[220px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R1" additionalClassNames="left-[81.41px] w-[17.173px]" />
      <Container9 />
    </div>
  );
}

function Container10() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container8 />
      <DroppableStageColumn1 />
    </div>
  );
}

function Container11() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[604px] top-[-29px] w-0" data-name="Container" />;
}

function Button7() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container12() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="❓" />
      <TextBackgroundImageAndText1 text="MCQs" additionalClassNames="left-[63.45px] w-[35.078px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button7 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn2() {
  return (
    <div className="absolute h-[580px] left-[416px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R2" additionalClassNames="left-[80.47px] w-[19.066px]" />
      <Container12 />
    </div>
  );
}

function Container13() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container11 />
      <DroppableStageColumn2 />
    </div>
  );
}

function Container14() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[800px] top-[-29px] w-0" data-name="Container" />;
}

function Button8() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container15() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="✏️" />
      <TextBackgroundImageAndText1 text="Fill-in-the-blank" additionalClassNames="left-[33.94px] w-[94.125px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button8 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn3() {
  return (
    <div className="absolute h-[580px] left-[612px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R3" additionalClassNames="left-[80.3px] w-[19.391px]" />
      <Container15 />
    </div>
  );
}

function Container16() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container14 />
      <DroppableStageColumn3 />
    </div>
  );
}

function Container17() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[996px] top-[-29px] w-0" data-name="Container" />;
}

function Button9() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container18() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="📝" />
      <TextBackgroundImageAndText1 text="Write" additionalClassNames="left-[65.61px] w-[30.781px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button9 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn4() {
  return (
    <div className="absolute h-[580px] left-[808px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R4" additionalClassNames="left-[80.17px] w-[19.653px]" />
      <Container18 />
    </div>
  );
}

function Container19() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container17 />
      <DroppableStageColumn4 />
    </div>
  );
}

function Container20() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[1192px] top-[-29px] w-0" data-name="Container" />;
}

function Button10() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container21() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="🧠" />
      <TextBackgroundImageAndText1 text="Mindmap" additionalClassNames="left-[54.31px] w-[53.375px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button10 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn5() {
  return (
    <div className="absolute h-[580px] left-[1004px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R5" additionalClassNames="left-[80.35px] w-[19.302px]" />
      <Container21 />
    </div>
  );
}

function Container22() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container20 />
      <DroppableStageColumn5 />
    </div>
  );
}

function Container23() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[1388px] top-[-29px] w-0" data-name="Container" />;
}

function Button11() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container24() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="👤" />
      <TextBackgroundImageAndText1 text="Avatar" additionalClassNames="left-[62.56px] w-[36.859px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button11 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn6() {
  return (
    <div className="absolute h-[580px] left-[1200px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R6" additionalClassNames="left-[80.21px] w-[19.577px]" />
      <Container24 />
    </div>
  );
}

function Container25() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container23 />
      <DroppableStageColumn6 />
    </div>
  );
}

function Container26() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[1584px] top-[-29px] w-0" data-name="Container" />;
}

function Button12() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container27() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="❓" />
      <TextBackgroundImageAndText1 text="MCQs" additionalClassNames="left-[63.45px] w-[35.078px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button12 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn7() {
  return (
    <div className="absolute h-[580px] left-[1396px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R7" additionalClassNames="left-[80.72px] w-[18.569px]" />
      <Container27 />
    </div>
  );
}

function Container28() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container26 />
      <DroppableStageColumn7 />
    </div>
  );
}

function Container29() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[1780px] top-[-29px] w-0" data-name="Container" />;
}

function Button13() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container30() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="📝" />
      <TextBackgroundImageAndText1 text="Write" additionalClassNames="left-[65.61px] w-[30.781px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button13 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn8() {
  return (
    <div className="absolute h-[580px] left-[1592px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R8" additionalClassNames="left-[80.19px] w-[19.613px]" />
      <Container30 />
    </div>
  );
}

function Container31() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container29 />
      <DroppableStageColumn8 />
    </div>
  );
}

function Container32() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[1976px] top-[-29px] w-0" data-name="Container" />;
}

function Button14() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container33() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="✏️" />
      <TextBackgroundImageAndText1 text="Fill-in-the-blank" additionalClassNames="left-[33.94px] w-[94.125px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button14 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn9() {
  return (
    <div className="absolute h-[580px] left-[1788px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R9" additionalClassNames="left-[80.21px] w-[19.579px]" />
      <Container33 />
    </div>
  );
}

function Container34() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container32 />
      <DroppableStageColumn9 />
    </div>
  );
}

function Container35() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[2172px] top-[-29px] w-0" data-name="Container" />;
}

function Button15() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container36() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="❓" />
      <TextBackgroundImageAndText1 text="MCQs" additionalClassNames="left-[63.45px] w-[35.078px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button15 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn10() {
  return (
    <div className="absolute h-[580px] left-[1984px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R10" additionalClassNames="left-[76.6px] w-[26.794px]" />
      <Container36 />
    </div>
  );
}

function Container37() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container35 />
      <DroppableStageColumn10 />
    </div>
  );
}

function Container38() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[2368px] top-[-29px] w-0" data-name="Container" />;
}

function Button16() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container39() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="👤" />
      <TextBackgroundImageAndText1 text="Avatar" additionalClassNames="left-[62.56px] w-[36.859px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button16 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn11() {
  return (
    <div className="absolute h-[580px] left-[2180px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R11" additionalClassNames="left-[77.77px] w-[24.468px]" />
      <Container39 />
    </div>
  );
}

function Container40() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container38 />
      <DroppableStageColumn11 />
    </div>
  );
}

function Container41() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[2564px] top-[-29px] w-0" data-name="Container" />;
}

function Button17() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container42() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="📝" />
      <TextBackgroundImageAndText1 text="Write" additionalClassNames="left-[65.61px] w-[30.781px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button17 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn12() {
  return (
    <div className="absolute h-[580px] left-[2376px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R12" additionalClassNames="left-[76.82px] w-[26.362px]" />
      <Container42 />
    </div>
  );
}

function Container43() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container41 />
      <DroppableStageColumn12 />
    </div>
  );
}

function Container44() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[2760px] top-[-29px] w-0" data-name="Container" />;
}

function Button18() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container45() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="🧠" />
      <TextBackgroundImageAndText1 text="Mindmap" additionalClassNames="left-[54.31px] w-[53.375px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button18 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn13() {
  return (
    <div className="absolute h-[580px] left-[2572px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R13" additionalClassNames="left-[76.66px] w-[26.687px]" />
      <Container45 />
    </div>
  );
}

function Container46() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container44 />
      <DroppableStageColumn13 />
    </div>
  );
}

function Container47() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[2956px] top-[-29px] w-0" data-name="Container" />;
}

function Button19() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container48() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="❓" />
      <TextBackgroundImageAndText1 text="MCQs" additionalClassNames="left-[63.45px] w-[35.078px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button19 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn14() {
  return (
    <div className="absolute h-[580px] left-[2768px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R14" additionalClassNames="left-[76.53px] w-[26.949px]" />
      <Container48 />
    </div>
  );
}

function Container49() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container47 />
      <DroppableStageColumn14 />
    </div>
  );
}

function Container50() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[3152px] top-[-29px] w-0" data-name="Container" />;
}

function Button20() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container51() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="✏️" />
      <TextBackgroundImageAndText1 text="Fill-in-the-blank" additionalClassNames="left-[33.94px] w-[94.125px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button20 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn15() {
  return (
    <div className="absolute h-[580px] left-[2964px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R15" additionalClassNames="left-[76.7px] w-[26.598px]" />
      <Container51 />
    </div>
  );
}

function Container52() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container50 />
      <DroppableStageColumn15 />
    </div>
  );
}

function Container53() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[3348px] top-[-29px] w-0" data-name="Container" />;
}

function Button21() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container54() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="👤" />
      <TextBackgroundImageAndText1 text="Avatar" additionalClassNames="left-[62.56px] w-[36.859px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button21 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn16() {
  return (
    <div className="absolute h-[580px] left-[3160px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R16" additionalClassNames="left-[76.56px] w-[26.873px]" />
      <Container54 />
    </div>
  );
}

function Container55() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container53 />
      <DroppableStageColumn16 />
    </div>
  );
}

function Container56() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[3544px] top-[-29px] w-0" data-name="Container" />;
}

function Button22() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container57() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="📝" />
      <TextBackgroundImageAndText1 text="Write" additionalClassNames="left-[65.61px] w-[30.781px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button22 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn17() {
  return (
    <div className="absolute h-[580px] left-[3356px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R17" additionalClassNames="left-[77.07px] w-[25.864px]" />
      <Container57 />
    </div>
  );
}

function Container58() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container56 />
      <DroppableStageColumn17 />
    </div>
  );
}

function Container59() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[3740px] top-[-29px] w-0" data-name="Container" />;
}

function Button23() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container60() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="❓" />
      <TextBackgroundImageAndText1 text="MCQs" additionalClassNames="left-[63.45px] w-[35.078px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button23 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn18() {
  return (
    <div className="absolute h-[580px] left-[3552px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R18" additionalClassNames="left-[76.55px] w-[26.909px]" />
      <Container60 />
    </div>
  );
}

function Container61() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container59 />
      <DroppableStageColumn18 />
    </div>
  );
}

function Container62() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[3936px] top-[-29px] w-0" data-name="Container" />;
}

function Button24() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container63() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="🧠" />
      <TextBackgroundImageAndText1 text="Mindmap" additionalClassNames="left-[54.31px] w-[53.375px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button24 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn19() {
  return (
    <div className="absolute h-[580px] left-[3748px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R19" additionalClassNames="left-[76.56px] w-[26.875px]" />
      <Container63 />
    </div>
  );
}

function Container64() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container62 />
      <DroppableStageColumn19 />
    </div>
  );
}

function Container65() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[4132px] top-[-29px] w-0" data-name="Container" />;
}

function Button25() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container66() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="✏️" />
      <TextBackgroundImageAndText1 text="Fill-in-the-blank" additionalClassNames="left-[33.94px] w-[94.125px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button25 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn20() {
  return (
    <div className="absolute h-[580px] left-[3944px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R20" additionalClassNames="left-[75.66px] w-[28.688px]" />
      <Container66 />
    </div>
  );
}

function Container67() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container65 />
      <DroppableStageColumn20 />
    </div>
  );
}

function Container68() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[4328px] top-[-29px] w-0" data-name="Container" />;
}

function Button26() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container69() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="❓" />
      <TextBackgroundImageAndText1 text="MCQs" additionalClassNames="left-[63.45px] w-[35.078px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button26 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn21() {
  return (
    <div className="absolute h-[580px] left-[4140px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R21" additionalClassNames="left-[76.82px] w-[26.362px]" />
      <Container69 />
    </div>
  );
}

function Container70() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container68 />
      <DroppableStageColumn21 />
    </div>
  );
}

function Container71() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[4524px] top-[-29px] w-0" data-name="Container" />;
}

function Button27() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container72() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="📝" />
      <TextBackgroundImageAndText1 text="Write" additionalClassNames="left-[65.61px] w-[30.781px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button27 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn22() {
  return (
    <div className="absolute h-[580px] left-[4336px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R22" additionalClassNames="left-[75.87px] w-[28.256px]" />
      <Container72 />
    </div>
  );
}

function Container73() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container71 />
      <DroppableStageColumn22 />
    </div>
  );
}

function Container74() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[4720px] top-[-29px] w-0" data-name="Container" />;
}

function Button28() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container75() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="👤" />
      <TextBackgroundImageAndText1 text="Avatar" additionalClassNames="left-[62.56px] w-[36.859px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button28 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn23() {
  return (
    <div className="absolute h-[580px] left-[4532px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R23" additionalClassNames="left-[75.71px] w-[28.58px]" />
      <Container75 />
    </div>
  );
}

function Container76() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container74 />
      <DroppableStageColumn23 />
    </div>
  );
}

function Container77() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[4916px] top-[-29px] w-0" data-name="Container" />;
}

function Button29() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container78() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="❓" />
      <TextBackgroundImageAndText1 text="MCQs" additionalClassNames="left-[63.45px] w-[35.078px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button29 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn24() {
  return (
    <div className="absolute h-[580px] left-[4728px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R24" additionalClassNames="left-[75.69px] w-[28.614px]" />
      <Container78 />
    </div>
  );
}

function Container79() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container77 />
      <DroppableStageColumn24 />
    </div>
  );
}

function Container80() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[5112px] top-[-29px] w-0" data-name="Container" />;
}

function Button30() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container81() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="✏️" />
      <TextBackgroundImageAndText1 text="Fill-in-the-blank" additionalClassNames="left-[33.94px] w-[94.125px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button30 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn25() {
  return (
    <div className="absolute h-[580px] left-[4924px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R25" additionalClassNames="left-[75.75px] w-[28.491px]" />
      <Container81 />
    </div>
  );
}

function Container82() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container80 />
      <DroppableStageColumn25 />
    </div>
  );
}

function Container83() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[5308px] top-[-29px] w-0" data-name="Container" />;
}

function Button31() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container84() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="🧠" />
      <TextBackgroundImageAndText1 text="Mindmap" additionalClassNames="left-[54.31px] w-[53.375px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button31 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn26() {
  return (
    <div className="absolute h-[580px] left-[5120px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R26" additionalClassNames="left-[75.62px] w-[28.766px]" />
      <Container84 />
    </div>
  );
}

function Container85() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container83 />
      <DroppableStageColumn26 />
    </div>
  );
}

function Container86() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[5504px] top-[-29px] w-0" data-name="Container" />;
}

function Button32() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container87() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="📝" />
      <TextBackgroundImageAndText1 text="Write" additionalClassNames="left-[65.61px] w-[30.781px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button32 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn27() {
  return (
    <div className="absolute h-[580px] left-[5316px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R27" additionalClassNames="left-[76.12px] w-[27.758px]" />
      <Container87 />
    </div>
  );
}

function Container88() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container86 />
      <DroppableStageColumn27 />
    </div>
  );
}

function Container89() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[5700px] top-[-29px] w-0" data-name="Container" />;
}

function Button33() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container90() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="❓" />
      <TextBackgroundImageAndText1 text="MCQs" additionalClassNames="left-[63.45px] w-[35.078px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button33 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn28() {
  return (
    <div className="absolute h-[580px] left-[5512px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R28" additionalClassNames="left-[75.6px] w-[28.803px]" />
      <Container90 />
    </div>
  );
}

function Container91() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container89 />
      <DroppableStageColumn28 />
    </div>
  );
}

function Container92() {
  return <div className="absolute bg-[rgba(255,255,255,0.05)] h-[580px] left-[5896px] top-[-29px] w-0" data-name="Container" />;
}

function Button34() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container93() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="👤" />
      <TextBackgroundImageAndText1 text="Avatar" additionalClassNames="left-[62.56px] w-[36.859px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button34 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn29() {
  return (
    <div className="absolute h-[580px] left-[5708px] rounded-[14px] top-[-29px] w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R29" additionalClassNames="left-[75.62px] w-[28.769px]" />
      <Container93 />
    </div>
  );
}

function Container94() {
  return (
    <div className="absolute left-[-24px] size-0 top-[29px]" data-name="Container">
      <Container92 />
      <DroppableStageColumn29 />
    </div>
  );
}

function Button35() {
  return (
    <div className="absolute bg-[rgba(0,0,0,0.2)] content-stretch flex flex-col items-start left-[8px] opacity-0 pb-0 pt-[6px] px-[6px] rounded-[33554428px] size-[24px] top-[8px]" data-name="Button">
      <IconBackgroundImage />
    </div>
  );
}

function Container95() {
  return (
    <ContainerBackgroundImage additionalClassNames="left-[8px] top-[56px]">
      <TextBackgroundImageAndText text="📝" />
      <TextBackgroundImageAndText1 text="Write" additionalClassNames="left-[65.61px] w-[30.781px]" />
      <TextBackgroundImageAndText2 text="active" additionalClassNames="left-[61.63px] w-[38.734px]" />
      <Button35 />
    </ContainerBackgroundImage>
  );
}

function DroppableStageColumn30() {
  return (
    <div className="absolute h-[580px] left-[5880px] rounded-[14px] top-0 w-[180px]" data-name="DroppableStageColumn">
      <TextBackgroundImageAndText3 text="R30" additionalClassNames="left-[75.51px] w-[28.989px]" />
      <Container95 />
    </div>
  );
}

function Container96() {
  return (
    <div className="absolute h-[628px] left-0 overflow-clip top-0 w-[1293px]" data-name="Container">
      <Container7 />
      <Container10 />
      <Container13 />
      <Container16 />
      <Container19 />
      <Container22 />
      <Container25 />
      <Container28 />
      <Container31 />
      <Container34 />
      <Container37 />
      <Container40 />
      <Container43 />
      <Container46 />
      <Container49 />
      <Container52 />
      <Container55 />
      <Container58 />
      <Container61 />
      <Container64 />
      <Container67 />
      <Container70 />
      <Container73 />
      <Container76 />
      <Container79 />
      <Container82 />
      <Container85 />
      <Container88 />
      <Container91 />
      <Container94 />
      <DroppableStageColumn30 />
    </div>
  );
}

function Container97() {
  return <div className="bg-gradient-to-r from-[#ad46ff] h-[4px] rounded-[33554428px] shrink-0 to-[#f6339a] w-full" data-name="Container" />;
}

function Container98() {
  return (
    <div className="absolute bg-[rgba(255,255,255,0.1)] content-stretch flex flex-col h-[4px] items-start left-0 overflow-clip pl-0 pr-[323.25px] py-0 rounded-[33554428px] top-[660px] w-[1293px]" data-name="Container">
      <Container97 />
    </div>
  );
}

function Container99() {
  return <div className="absolute bg-gradient-to-b from-[rgba(0,0,0,0)] h-[664px] left-0 to-[rgba(0,0,0,0)] top-0 via-50% via-[rgba(255,255,255,0.1)] w-px" data-name="Container" />;
}

function Container100() {
  return (
    <div className="h-[664px] relative shrink-0 w-full" data-name="Container">
      <Container96 />
      <Container98 />
      <Container99 />
    </div>
  );
}

function Text3() {
  return (
    <div className="h-[20px] relative shrink-0 w-[173.344px]" data-name="Text">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid relative size-full">
        <p className="absolute font-['Inter:Semi_Bold',sans-serif] font-semibold leading-[20px] left-0 not-italic text-[14px] text-[rgba(255,255,255,0.5)] text-nowrap top-0 tracking-[1.2496px] uppercase">Available Methods</p>
      </div>
    </div>
  );
}

function Text4() {
  return (
    <div className="bg-[rgba(255,255,255,0.1)] h-[18px] relative rounded-[33554428px] shrink-0 w-[135.453px]" data-name="Text">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid relative size-full">
        <p className="absolute font-['Inter:Semi_Bold',sans-serif] font-semibold leading-[14.286px] left-[8px] not-italic text-[10px] text-[rgba(255,255,255,0.4)] text-nowrap top-[2px] tracking-[1.5172px] uppercase">Drag to timeline</p>
      </div>
    </div>
  );
}

function Heading1() {
  return (
    <div className="content-stretch flex gap-[8px] h-[20px] items-center relative shrink-0 w-full" data-name="Heading 3">
      <Text3 />
      <Text4 />
    </div>
  );
}

function Container101() {
  return (
    <BackgroundImage2>
      <TextBackgroundImageAndText5 text="Course View" />
      <TextBackgroundImageAndText6 text="L Stage Only" />
    </BackgroundImage2>
  );
}

function DraggableToolboxItem() {
  return (
    <DraggableToolboxItemBackgroundImage additionalClassNames="left-0 w-[149.656px]">
      <TextBackgroundImageAndText4 text="👁️" />
      <Container101 />
    </DraggableToolboxItemBackgroundImage>
  );
}

function Container102() {
  return (
    <BackgroundImage2>
      <TextBackgroundImageAndText5 text="Summary" />
      <TextBackgroundImageAndText6 text="L Stage Only" />
    </BackgroundImage2>
  );
}

function DraggableToolboxItem1() {
  return (
    <DraggableToolboxItemBackgroundImage additionalClassNames="left-[161.66px] w-[149.656px]">
      <TextBackgroundImageAndText4 text="📜" />
      <Container102 />
    </DraggableToolboxItemBackgroundImage>
  );
}

function Container103() {
  return (
    <BackgroundImage2>
      <TextBackgroundImageAndText5 text="Podcast" />
      <TextBackgroundImageAndText6 text="L Stage Only" />
    </BackgroundImage2>
  );
}

function DraggableToolboxItem2() {
  return (
    <DraggableToolboxItemBackgroundImage additionalClassNames="left-[323.31px] w-[149.656px]">
      <TextBackgroundImageAndText4 text="🎧" />
      <Container103 />
    </DraggableToolboxItemBackgroundImage>
  );
}

function Container104() {
  return (
    <BackgroundImage2>
      <TextBackgroundImageAndText5 text="Video" />
      <TextBackgroundImageAndText6 text="L Stage Only" />
    </BackgroundImage2>
  );
}

function DraggableToolboxItem3() {
  return (
    <DraggableToolboxItemBackgroundImage additionalClassNames="left-[484.97px] w-[149.656px]">
      <TextBackgroundImageAndText4 text="🎥" />
      <Container104 />
    </DraggableToolboxItemBackgroundImage>
  );
}

function DraggableToolboxItem4() {
  return (
    <DraggableToolboxItemBackgroundImage additionalClassNames="left-[646.63px] w-[133.828px]">
      <TextBackgroundImageAndText4 text="🪧" />
      <TextBackgroundImageAndText7 text="Flashcards" />
    </DraggableToolboxItemBackgroundImage>
  );
}

function DraggableToolboxItem5() {
  return (
    <DraggableToolboxItemBackgroundImage additionalClassNames="left-[792.45px] w-[106.078px]">
      <TextBackgroundImageAndText4 text="❓" />
      <TextBackgroundImageAndText7 text="MCQs" />
    </DraggableToolboxItemBackgroundImage>
  );
}

function DraggableToolboxItem6() {
  return (
    <DraggableToolboxItemBackgroundImage additionalClassNames="left-[910.53px] w-[165.125px]">
      <TextBackgroundImageAndText4 text="✏️" />
      <TextBackgroundImageAndText7 text="Fill-in-the-blank" />
    </DraggableToolboxItemBackgroundImage>
  );
}

function DraggableToolboxItem7() {
  return (
    <DraggableToolboxItemBackgroundImage additionalClassNames="left-[1087.66px] w-[124.375px]">
      <TextBackgroundImageAndText4 text="🧠" />
      <TextBackgroundImageAndText7 text="Mindmap" />
    </DraggableToolboxItemBackgroundImage>
  );
}

function DraggableToolboxItem8() {
  return (
    <BackgroundImage3 additionalClassNames="left-0 w-[101.781px]">
      <TextBackgroundImageAndText4 text="📝" />
      <TextBackgroundImageAndText7 text="Write" />
    </BackgroundImage3>
  );
}

function DraggableToolboxItem9() {
  return (
    <BackgroundImage3 additionalClassNames="left-[113.78px] w-[107.859px]">
      <TextBackgroundImageAndText4 text="👤" />
      <TextBackgroundImageAndText7 text="Avatar" />
    </BackgroundImage3>
  );
}

function Container105() {
  return (
    <div className="h-[123px] relative shrink-0 w-full" data-name="Container">
      <DraggableToolboxItem />
      <DraggableToolboxItem1 />
      <DraggableToolboxItem2 />
      <DraggableToolboxItem3 />
      <DraggableToolboxItem4 />
      <DraggableToolboxItem5 />
      <DraggableToolboxItem6 />
      <DraggableToolboxItem7 />
      <DraggableToolboxItem8 />
      <DraggableToolboxItem9 />
    </div>
  );
}

function Container106() {
  return (
    <div className="bg-[rgba(255,255,255,0.05)] h-[217px] relative rounded-[16px] shrink-0 w-full" data-name="Container">
      <div aria-hidden="true" className="absolute border border-[rgba(255,255,255,0.05)] border-solid inset-0 pointer-events-none rounded-[16px]" />
      <div className="size-full">
        <div className="content-stretch flex flex-col gap-[24px] items-start pb-px pt-[25px] px-[25px] relative size-full">
          <Heading1 />
          <Container105 />
        </div>
      </div>
    </div>
  );
}

function LearningPath() {
  return (
    <div className="bg-transparent h-[1087px] relative shrink-0 w-full" data-name="LearningPath">
      <div className="overflow-clip rounded-[inherit] size-full">
        <div className="content-stretch flex flex-col gap-[48px] items-start pb-0 pt-[24px] px-[24px] relative size-full">
          <Header />
          <Container100 />
          <Container106 />
        </div>
      </div>
    </div>
  );
}

export default function LearningPathOptions() {
  return (
    <div className="bg-transparent content-stretch flex flex-col items-start relative size-full" data-name="Learning Path Options">
      <LearningPath />
    </div>
  );
}