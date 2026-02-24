import { adjust, darken, invert, isDark, lighten } from 'khroma';

// Inlined constants from erDiagram-oldHardcodedValues.js
const oldAttributeBackgroundColorOdd = '#ffffff';
const oldAttributeBackgroundColorEven = '#f4f4f4';

// Inlined helper from theme-helpers.js
const mkBorder = (col: string, darkMode: boolean) => {
  return darkMode ? lighten(col, 10) : darken(col, 10);
};

class Theme {
  [key: string]: any; // Allow indexing for dynamic property assignment

  constructor() {
    /** # Base variables */
    /**
     * - Background - used to know what the background color is of the diagram. This is used for
     *   deducing colors for instance line color. Default value is #f4f4f4.
     */
    this.background = '#f4f4f4';

    this.primaryColor = '#fff4dd';

    this.noteBkgColor = '#fff5ad';
    this.noteTextColor = '#333';

    this.THEME_COLOR_LIMIT = 12;

    // dark
    this.darkMode = false; // Default to false, can be overridden

    this.fontFamily = '"trebuchet ms", verdana, arial, sans-serif';
    this.fontSize = '16px';
  }
  updateColors(overrides: any = {}) {
    // The || is to make sure that if the variable has been defined by a user override that value is to be used

    // Growth Student Palette
    const GS_PURPLE_DARK = '#1e1b4b'; // Main background
    const GS_PURPLE_LIGHT = '#5b21b6'; // Light mode background
    const GS_CARD_DARK = '#0f0e24'; // Card background
    const GS_ACCENT_PURPLE = '#8b5cf6'; // Violet 500
    const GS_ACCENT_PINK = '#ec4899'; // Pink 500
    const GS_ACCENT_TEAL = '#14b8a6'; // Teal 500
    const GS_TEXT_LIGHT = '#f8fafc';
    const GS_TEXT_DARK = '#1e293b';

    /* Main */
    if (this.darkMode) {
      this.background = overrides.background || GS_CARD_DARK; // Default to card dark for diagrams
      this.primaryColor = this.primaryColor || GS_ACCENT_PURPLE;
      this.secondaryColor = this.secondaryColor || GS_ACCENT_PINK;
      this.tertiaryColor = this.tertiaryColor || GS_ACCENT_TEAL;
      this.primaryTextColor = this.primaryTextColor || GS_TEXT_LIGHT;
      this.lineColor = this.lineColor || '#94a3b8'; // Slate 400
      this.primaryBorderColor = this.primaryBorderColor || '#7c3aed'; // Violet 600
    } else {
      this.background = overrides.background || '#ffffff';
      this.primaryColor = this.primaryColor || '#ede9fe'; // Violet 100
      this.secondaryColor = this.secondaryColor || '#fce7f3'; // Pink 100
      this.tertiaryColor = this.tertiaryColor || '#ccfbf1'; // Teal 100
      this.primaryTextColor = this.primaryTextColor || GS_TEXT_DARK;
      this.lineColor = this.lineColor || '#64748b'; // Slate 500
      this.primaryBorderColor = this.primaryBorderColor || GS_ACCENT_PURPLE;
    }

    this.secondaryBorderColor =
      this.secondaryBorderColor || mkBorder(this.secondaryColor, this.darkMode);
    this.tertiaryBorderColor =
      this.tertiaryBorderColor || mkBorder(this.tertiaryColor, this.darkMode);
    
    this.noteBkgColor = this.darkMode ? '#334155' : '#fff5ad';
    this.noteTextColor = this.darkMode ? '#f8fafc' : '#333';
    this.noteBorderColor = this.noteBorderColor || mkBorder(this.noteBkgColor, this.darkMode);

    this.secondaryTextColor = this.secondaryTextColor || this.primaryTextColor;
    this.tertiaryTextColor = this.tertiaryTextColor || this.primaryTextColor;
    this.arrowheadColor = this.arrowheadColor || this.lineColor;
    this.textColor = this.textColor || this.primaryTextColor;

    // TODO: should this instead default to secondaryBorderColor?
    this.border2 = this.border2 || this.tertiaryBorderColor;

    /* Flowchart variables */
    this.nodeBkg = this.nodeBkg || this.primaryColor;
    this.mainBkg = this.mainBkg || this.primaryColor;
    this.nodeBorder = this.nodeBorder || this.primaryBorderColor;
    this.clusterBkg = this.clusterBkg || (this.darkMode ? '#1e293b' : this.tertiaryColor);
    this.clusterBorder = this.clusterBorder || this.tertiaryBorderColor;
    this.defaultLinkColor = this.defaultLinkColor || this.lineColor;
    this.titleColor = this.titleColor || this.primaryTextColor;
    this.edgeLabelBackground =
      this.edgeLabelBackground ||
      (this.darkMode ? '#334155' : this.secondaryColor); // Darker slate for edge labels in dark mode
    this.nodeTextColor = this.nodeTextColor || this.primaryTextColor;
    
    /* Sequence Diagram variables */
    this.actorBorder = this.actorBorder || this.primaryBorderColor;
    this.actorBkg = this.actorBkg || this.mainBkg;
    this.actorTextColor = this.actorTextColor || this.primaryTextColor;
    this.actorLineColor = this.actorLineColor || this.actorBorder;
    this.labelBoxBkgColor = this.labelBoxBkgColor || this.actorBkg;
    this.signalColor = this.signalColor || this.textColor;
    this.signalTextColor = this.signalTextColor || this.textColor;
    this.labelBoxBorderColor = this.labelBoxBorderColor || this.actorBorder;
    this.labelTextColor = this.labelTextColor || this.actorTextColor;
    this.loopTextColor = this.loopTextColor || this.actorTextColor;
    this.activationBorderColor = this.activationBorderColor || darken(this.secondaryColor, 10);
    this.activationBkgColor = this.activationBkgColor || this.secondaryColor;
    this.sequenceNumberColor = this.sequenceNumberColor || '#fff'; // Usually white numbers on dark badges

    /* Gantt chart variables */
    this.sectionBkgColor = this.sectionBkgColor || (this.darkMode ? '#1e293b' : this.secondaryColor);
    this.altSectionBkgColor = this.altSectionBkgColor || (this.darkMode ? '#0f172a' : 'white');
    this.sectionBkgColor2 = this.sectionBkgColor2 || this.primaryColor;
    this.excludeBkgColor = this.excludeBkgColor || (this.darkMode ? '#334155' : '#eeeeee');
    this.taskBorderColor = this.taskBorderColor || this.primaryBorderColor;
    this.taskBkgColor = this.taskBkgColor || this.primaryColor;
    this.activeTaskBorderColor = this.activeTaskBorderColor || this.primaryColor;
    this.activeTaskBkgColor = this.activeTaskBkgColor || lighten(this.primaryColor, 23);
    this.gridColor = this.gridColor || (this.darkMode ? '#475569' : 'lightgrey');
    this.doneTaskBkgColor = this.doneTaskBkgColor || (this.darkMode ? '#475569' : 'lightgrey');
    this.doneTaskBorderColor = this.doneTaskBorderColor || 'grey';
    this.critBorderColor = this.critBorderColor || '#ff8888';
    this.critBkgColor = this.critBkgColor || 'red';
    this.todayLineColor = this.todayLineColor || 'red';
    this.vertLineColor = this.vertLineColor || (this.darkMode ? '#64748b' : 'navy');
    this.taskTextColor = this.taskTextColor || this.primaryTextColor;
    this.taskTextOutsideColor = this.taskTextOutsideColor || this.primaryTextColor;
    this.taskTextLightColor = this.taskTextLightColor || this.primaryTextColor;
    this.taskTextDarkColor = this.taskTextDarkColor || this.primaryTextColor;
    this.taskTextClickableColor = this.taskTextClickableColor || '#003163';

    /* Sequence Diagram variables */
    this.personBorder = this.personBorder || this.primaryBorderColor;
    this.personBkg = this.personBkg || this.mainBkg;

    /* ER diagram */
    if (this.darkMode) {
      this.rowOdd = this.rowOdd || '#1e293b';
      this.rowEven = this.rowEven || '#0f172a';
    } else {
      this.rowOdd = this.rowOdd || '#ffffff';
      this.rowEven = this.rowEven || '#f8fafc';
    }

    /* state colors */
    this.transitionColor = this.transitionColor || this.lineColor;
    this.transitionLabelColor = this.transitionLabelColor || this.textColor;
    this.stateLabelColor = this.stateLabelColor || this.stateBkg || this.primaryTextColor;
    this.stateBkg = this.stateBkg || this.mainBkg;
    this.labelBackgroundColor = this.labelBackgroundColor || this.stateBkg;
    this.compositeBackground = this.compositeBackground || this.background || this.tertiaryColor;
    this.altBackground = this.altBackground || this.tertiaryColor;
    this.compositeTitleBackground = this.compositeTitleBackground || this.mainBkg;
    this.compositeBorder = this.compositeBorder || this.nodeBorder;
    this.innerEndBackground = this.nodeBorder;
    this.errorBkgColor = this.errorBkgColor || this.tertiaryColor;
    this.errorTextColor = this.errorTextColor || this.tertiaryTextColor;
    this.specialStateColor = this.lineColor;

    /* Color Scale */
    this.cScale0 = this.cScale0 || this.primaryColor;
    this.cScale1 = this.cScale1 || this.secondaryColor;
    this.cScale2 = this.cScale2 || this.tertiaryColor;
    // Generated complementary colors based on Growth Palette
    this.cScale3 = this.cScale3 || '#3b82f6'; // Blue
    this.cScale4 = this.cScale4 || '#ef4444'; // Red
    this.cScale5 = this.cScale5 || '#eab308'; // Yellow
    this.cScale6 = this.cScale6 || '#22c55e'; // Green
    this.cScale7 = this.cScale7 || '#f97316'; // Orange
    this.cScale8 = this.cScale8 || '#a855f7'; // Purple
    this.cScale9 = this.cScale9 || '#06b6d4'; // Cyan
    this.cScale10 = this.cScale10 || '#d946ef'; // Fuchsia
    this.cScale11 = this.cScale11 || '#6366f1'; // Indigo

    if (this.darkMode) {
       // Darken logic handled manually or by khroma if needed, but we set explicit hex
    }

    // Setup the inverted color for the set
    for (let i = 0; i < this.THEME_COLOR_LIMIT; i++) {
      this['cScaleInv' + i] = this['cScaleInv' + i] || invert(this['cScale' + i]);
    }
    
    // Setup the peer color for the set
    for (let i = 0; i < this.THEME_COLOR_LIMIT; i++) {
        // Simple lightening/darkening for borders
        this['cScalePeer' + i] = this['cScalePeer' + i] || (this.darkMode ? lighten(this['cScale' + i], 10) : darken(this['cScale' + i], 10));
    }

    // Setup the label color for the set
    this.scaleLabelColor = this.scaleLabelColor || (this.darkMode ? GS_TEXT_LIGHT : this.labelTextColor);
    for (let i = 0; i < this.THEME_COLOR_LIMIT; i++) {
      this['cScaleLabel' + i] = this['cScaleLabel' + i] || this.scaleLabelColor;
    }

    const multiplier = this.darkMode ? -4 : -1;
    for (let i = 0; i < 5; i++) {
      this['surface' + i] =
        this['surface' + i] ||
        adjust(this.mainBkg, { h: 180, s: -15, l: multiplier * (5 + i * 3) });
      this['surfacePeer' + i] =
        this['surfacePeer' + i] ||
        adjust(this.mainBkg, { h: 180, s: -15, l: multiplier * (8 + i * 3) });
    }

    /* class */
    this.classText = this.classText || this.textColor;

    /* user-journey */
    this.fillType0 = this.fillType0 || this.primaryColor;
    this.fillType1 = this.fillType1 || this.secondaryColor;
    this.fillType2 = this.fillType2 || adjust(this.primaryColor, { h: 64 });
    this.fillType3 = this.fillType3 || adjust(this.secondaryColor, { h: 64 });
    this.fillType4 = this.fillType4 || adjust(this.primaryColor, { h: -64 });
    this.fillType5 = this.fillType5 || adjust(this.secondaryColor, { h: -64 });
    this.fillType6 = this.fillType6 || adjust(this.primaryColor, { h: 128 });
    this.fillType7 = this.fillType7 || adjust(this.secondaryColor, { h: 128 });

    /* pie */
    this.pie1 = this.pie1 || this.primaryColor;
    this.pie2 = this.pie2 || this.secondaryColor;
    this.pie3 = this.pie3 || this.tertiaryColor;
    this.pie4 = this.pie4 || '#ef4444';
    this.pie5 = this.pie5 || '#eab308';
    this.pie6 = this.pie6 || '#22c55e';
    this.pie7 = this.pie7 || '#f97316';
    this.pie8 = this.pie8 || '#3b82f6';
    this.pie9 = this.pie9 || '#ec4899';
    this.pie10 = this.pie10 || '#6366f1';
    this.pie11 = this.pie11 || '#14b8a6';
    this.pie12 = this.pie12 || '#8b5cf6';
    this.pieTitleTextSize = this.pieTitleTextSize || '25px';
    this.pieTitleTextColor = this.pieTitleTextColor || this.primaryTextColor;
    this.pieSectionTextSize = this.pieSectionTextSize || '17px';
    this.pieSectionTextColor = this.pieSectionTextColor || this.textColor;
    this.pieLegendTextSize = this.pieLegendTextSize || '17px';
    this.pieLegendTextColor = this.pieLegendTextColor || this.primaryTextColor;
    this.pieStrokeColor = this.pieStrokeColor || (this.darkMode ? '#1e293b' : 'white');
    this.pieStrokeWidth = this.pieStrokeWidth || '2px';
    this.pieOuterStrokeWidth = this.pieOuterStrokeWidth || '2px';
    this.pieOuterStrokeColor = this.pieOuterStrokeColor || (this.darkMode ? '#1e293b' : 'white');
    this.pieOpacity = this.pieOpacity || '0.9';

    /* radar */
    this.radar = {
      axisColor: this.radar?.axisColor || this.lineColor,
      axisStrokeWidth: this.radar?.axisStrokeWidth || 2,
      axisLabelFontSize: this.radar?.axisLabelFontSize || 12,
      curveOpacity: this.radar?.curveOpacity || 0.5,
      curveStrokeWidth: this.radar?.curveStrokeWidth || 2,
      graticuleColor: this.radar?.graticuleColor || (this.darkMode ? '#334155' : '#DEDEDE'),
      graticuleStrokeWidth: this.radar?.graticuleStrokeWidth || 1,
      graticuleOpacity: this.radar?.graticuleOpacity || 0.3,
      legendBoxSize: this.radar?.legendBoxSize || 12,
      legendFontSize: this.radar?.legendFontSize || 12,
    };

    /* architecture */
    this.archEdgeColor = this.archEdgeColor || (this.darkMode ? '#94a3b8' : '#777');
    this.archEdgeArrowColor = this.archEdgeArrowColor || (this.darkMode ? '#94a3b8' : '#777');
    this.archEdgeWidth = this.archEdgeWidth || '3';
    this.archGroupBorderColor = this.archGroupBorderColor || (this.darkMode ? '#cbd5e1' : '#000');
    this.archGroupBorderWidth = this.archGroupBorderWidth || '2px';

    /* quadrant-graph */
    this.quadrant1Fill = this.quadrant1Fill || this.primaryColor;
    this.quadrant2Fill = this.quadrant2Fill || this.secondaryColor;
    this.quadrant3Fill = this.quadrant3Fill || this.tertiaryColor;
    this.quadrant4Fill = this.quadrant4Fill || '#f97316';
    this.quadrant1TextFill = this.quadrant1TextFill || this.primaryTextColor;
    this.quadrant2TextFill = this.quadrant2TextFill || this.primaryTextColor;
    this.quadrant3TextFill = this.quadrant3TextFill || this.primaryTextColor;
    this.quadrant4TextFill = this.quadrant4TextFill || this.primaryTextColor;
    this.quadrantPointFill = this.quadrantPointFill || (this.darkMode ? '#fff' : '#000');
    this.quadrantPointTextFill = this.quadrantPointTextFill || this.primaryTextColor;
    this.quadrantXAxisTextFill = this.quadrantXAxisTextFill || this.primaryTextColor;
    this.quadrantYAxisTextFill = this.quadrantYAxisTextFill || this.primaryTextColor;
    this.quadrantInternalBorderStrokeFill = this.quadrantInternalBorderStrokeFill || this.primaryBorderColor;
    this.quadrantExternalBorderStrokeFill = this.quadrantExternalBorderStrokeFill || this.primaryBorderColor;
    this.quadrantTitleFill = this.quadrantTitleFill || this.primaryTextColor;

    /* xychart */
    this.xyChart = {
      backgroundColor: this.xyChart?.backgroundColor || this.background,
      titleColor: this.xyChart?.titleColor || this.primaryTextColor,
      xAxisTitleColor: this.xyChart?.xAxisTitleColor || this.primaryTextColor,
      xAxisLabelColor: this.xyChart?.xAxisLabelColor || this.primaryTextColor,
      xAxisTickColor: this.xyChart?.xAxisTickColor || this.primaryTextColor,
      xAxisLineColor: this.xyChart?.xAxisLineColor || this.primaryTextColor,
      yAxisTitleColor: this.xyChart?.yAxisTitleColor || this.primaryTextColor,
      yAxisLabelColor: this.xyChart?.yAxisLabelColor || this.primaryTextColor,
      yAxisTickColor: this.xyChart?.yAxisTickColor || this.primaryTextColor,
      yAxisLineColor: this.xyChart?.yAxisLineColor || this.primaryTextColor,
      plotColorPalette:
        this.xyChart?.plotColorPalette ||
        '#8b5cf6,#ec4899,#14b8a6,#ef4444,#eab308,#3b82f6,#f97316,#22c55e,#06b6d4,#d946ef',
    };

    /* requirement-diagram */
    this.requirementBackground = this.requirementBackground || this.primaryColor;
    this.requirementBorderColor = this.requirementBorderColor || this.primaryBorderColor;
    this.requirementBorderSize = this.requirementBorderSize || '1';
    this.requirementTextColor = this.requirementTextColor || this.primaryTextColor;
    this.relationColor = this.relationColor || this.lineColor;
    this.relationLabelBackground = this.relationLabelBackground || this.edgeLabelBackground;
    this.relationLabelColor = this.relationLabelColor || this.actorTextColor;

    /* git */
    this.git0 = this.git0 || this.primaryColor;
    this.git1 = this.git1 || this.secondaryColor;
    this.git2 = this.git2 || this.tertiaryColor;
    this.git3 = this.git3 || '#ef4444';
    this.git4 = this.git4 || '#eab308';
    this.git5 = this.git5 || '#22c55e';
    this.git6 = this.git6 || '#3b82f6';
    this.git7 = this.git7 || '#f97316';
    
    this.gitInv0 = this.gitInv0 || invert(this.git0);
    this.gitInv1 = this.gitInv1 || invert(this.git1);
    this.gitInv2 = this.gitInv2 || invert(this.git2);
    this.gitInv3 = this.gitInv3 || invert(this.git3);
    this.gitInv4 = this.gitInv4 || invert(this.git4);
    this.gitInv5 = this.gitInv5 || invert(this.git5);
    this.gitInv6 = this.gitInv6 || invert(this.git6);
    this.gitInv7 = this.gitInv7 || invert(this.git7);
    
    this.branchLabelColor = this.branchLabelColor || this.primaryTextColor;
    this.gitBranchLabel0 = this.gitBranchLabel0 || this.branchLabelColor;
    this.gitBranchLabel1 = this.gitBranchLabel1 || this.branchLabelColor;
    this.gitBranchLabel2 = this.gitBranchLabel2 || this.branchLabelColor;
    this.gitBranchLabel3 = this.gitBranchLabel3 || this.branchLabelColor;
    this.gitBranchLabel4 = this.gitBranchLabel4 || this.branchLabelColor;
    this.gitBranchLabel5 = this.gitBranchLabel5 || this.branchLabelColor;
    this.gitBranchLabel6 = this.gitBranchLabel6 || this.branchLabelColor;
    this.gitBranchLabel7 = this.gitBranchLabel7 || this.branchLabelColor;

    this.tagLabelColor = this.tagLabelColor || this.primaryTextColor;
    this.tagLabelBackground = this.tagLabelBackground || this.primaryColor;
    this.tagLabelBorder = this.tagBorder || this.primaryBorderColor;
    this.tagLabelFontSize = this.tagLabelFontSize || '10px';
    this.commitLabelColor = this.commitLabelColor || this.secondaryTextColor;
    this.commitLabelBackground = this.commitLabelBackground || this.secondaryColor;
    this.commitLabelFontSize = this.commitLabelFontSize || '10px';

    /* -------------------------------------------------- */
    /* EntityRelationship diagrams                        */

    this.attributeBackgroundColorOdd =
      this.attributeBackgroundColorOdd || (this.darkMode ? '#1e293b' : oldAttributeBackgroundColorOdd);
    this.attributeBackgroundColorEven =
      this.attributeBackgroundColorEven || (this.darkMode ? '#0f172a' : oldAttributeBackgroundColorEven);
    /* -------------------------------------------------- */

  }
  calculate(overrides: any) {
    if (typeof overrides !== 'object') {
      // Calculate colors form base colors
      this.updateColors();
      return;
    }

    const keys = Object.keys(overrides);

    // Copy values from overrides, this is mainly for base colors
    keys.forEach((k) => {
      this[k] = overrides[k];
    });

    // Calculate colors form base colors
    this.updateColors(overrides);
    // Copy values from overrides again in case of an override of derived value
    keys.forEach((k) => {
      this[k] = overrides[k];
    });
  }
}

export const getThemeVariables = (userOverrides: any) => {
  const theme = new Theme();
  theme.calculate(userOverrides);
  return theme;
};