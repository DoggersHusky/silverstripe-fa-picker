import React, {Component, cloneElement} from 'react';
import classNames from 'classnames';
import { inject } from 'lib/Injector';
import PropTypes from 'prop-types';
import FAPickerIcon from '../components/FAPickerIcon.jsx';
import { PaginatedList } from 'react-paginated-list';
import FAPickerRemove from '../components/FAPickerRemove.jsx';
import FAPickerExpand from '../components/FAPickerExpand.jsx';
import ReactTooltip from 'react-tooltip';

class FAPickerField extends Component {

    constructor(props) {
        super(props);

        this.state = {
            // the selected icon
            value: (props.value ?? ""),
            // filtered list of icons
            filteredList: [],
            // active filters
            activeFilterStyle: "all",
            activeFilterFamily: "all",
            // recent list
            recentList: JSON.parse(localStorage.getItem("ss-fa-picker-recent") ?? '[]'),
            // toggles
            loadingIcons: true,
            iconHolderDisplay: "hide",
            recentListHolderToggle: false,
            showOverflow: false,
            // search
            searchValue: null,

            activeFamilyAvailableStyles: [],
        };

        this.handleChange = this.handleChange.bind(this);
        this.handleFilterFamilyAndOrStyleClick = this.handleFilterFamilyAndOrStyleClick.bind(this);
        // handle search icons
        this.searchIcons = this.searchIcons.bind(this);
        // handle toggling icon holder
        this.toggleIconHolder = this.toggleIconHolder.bind(this);
        // handle clicking on recent icon list button
        this.handleClickRecentList = this.handleClickRecentList.bind(this);
        // handle clicking the task update link
        this.handleClickUpdateTaskLink = this.handleClickUpdateTaskLink.bind(this);
        // handle clicking outisde the family overflow
        this.handleClickOutsideSelectFamilyOverflow = this.handleClickOutsideSelectFamilyOverflow.bind(this);
        this.familySelectRef = React.createRef();
        // handle clicking outside of the recent list
        this.handleClickOutsideRecentList = this.handleClickOutsideRecentList.bind(this);
        this.recentListRef = React.createRef();
    }


    componentDidUpdate(prevProps, prevState) {
        if (prevState.filteredList !== this.state.filteredList) {
            ReactTooltip.rebuild();
        }
    }

    componentDidMount() {
        document.addEventListener('mousedown', this.handleClickOutsideSelectFamilyOverflow);
        document.addEventListener('mousedown', this.handleClickOutsideRecentList);
    }

    componentWillUnmount() {
        document.removeEventListener('mousedown', this.handleClickOutsideSelectFamilyOverflow);
        document.removeEventListener('mousedown', this.handleClickOutsideRecentList);
    }

    /**
     * Handles when you click outside of the family overflow
     * @param {*} event
     */
    handleClickOutsideSelectFamilyOverflow(event) {
        const target = this.familySelectRef.current;
        // const eventClasses = event.target.className;
        const eventTarget = event.target.closest('.family-select__button');

        // if (target && !target.contains(event.target) && !eventClasses.includes('family-select__button')) {
        if (target && !target.contains(event.target) && !eventTarget) {
            this.setState({ showOverflow: false });
        }
    }

    /**
     * Handles when you click outside of the family overflow
     * @param {*} event
     */
    handleClickOutsideRecentList(event) {
        const target = this.familySelectRef.current;
        // const eventClasses = event.target.className;
        const eventTarget = event.target.closest('.fapicker-icons__recent-icon-button');

        // if (target && !target.contains(event.target) && !eventClasses.includes('fapicker-icons__recent-icon-button')) {
        if (target && !target.contains(event.target) && !eventTarget) {
            this.setState({ recentListHolderToggle: false });
        }
    }

    /**
     * handle when a new icon is selected
     * the icon click event passes to this handler
     */
    handleChange({value}) {
        const { onAutofill, name } = this.props;
        let {recentList} = this.state;
        let recentIndex = -1;

        //if item clicked is not in the array add
        //to the begin of array.
        recentIndex = recentList.indexOf(value);
        if (recentIndex == -1 && value !== "") {
            //add new item to the start of the recent array
            recentList.unshift(value);

            //if there is more than 12 items in the recent array
            //delete the last one
            if (recentList.length >= 25) {
                recentList.splice(24, 1);
            }

            //set the local storage
            localStorage.setItem("ss-fa-picker-recent", JSON.stringify(recentList));
        }

        //update the state
        this.setState({
            value: value,
            recentList: recentList,
            recentListHolderToggle: false,
        });

        const newValue = value;

        if (typeof onAutofill === 'function') {
            onAutofill(`${name}`, newValue);
        }
    }

    /**
     * handles what happens when the recent list
     * button is clicked
     */
    handleClickRecentList() {
        const {recentListHolderToggle} = this.state;
        let recentIconList;

        //create or get the array for favorites
        if (localStorage.getItem("ss-fa-picker-recent") === null) {
            recentIconList = [];
        }else{
            recentIconList = JSON.parse(localStorage.getItem("ss-fa-picker-recent"));
        }

        //update the state
        this.setState({
            recentList: recentIconList,
            recentListHolderToggle: recentListHolderToggle == false ? true : false,
        });
    }

    /**
     * Handle when a filter (Family/Style) is clicked
     * @param {string} family
     * @param {string} style
     */
    handleFilterFamilyAndOrStyleClick(family = null, style = null) {
        // what should we use to filter
        family = (family ? family : this.state.activeFilterFamily);
        style = (style ? style : this.state.activeFilterStyle);


        this.setState({
            filteredList: [],
        },
        () => {
            // update the filtered list as we want to always have a reference to the full list
            // also clear the search field
            this.setState({
                filteredList: this.filterByFamilyAndOrStyle(family, style),
                activeFilterFamily: family,
                activeFilterStyle: style,
                searchValue: "",
                recentListHolderToggle: false,
            });
        });
    }

    /**
     * Filters the the icons by family and or style
     * @param {string} family
     * @param {string} style
     * @returns {array} filtered array of icons
     */
    filterByFamilyAndOrStyle(family = null, style = null) {
        let list = fullIconList;

        // what should we use to filter
        family = (family ? family : this.state.activeFilterFamily);
        style = (style ? style : this.state.activeFilterStyle);

        // filter the family
        if (family && family !== 'all') {
            list = list.filter((icon) => {
                return (icon.iconFamily == family);
            });
        }

        // get the available styles for the active family
        let activeFamilyAvailableStyles = [];
        for (let i = 0; i < iconStyles.length; i++) {
            if (list.some(item => item.iconStyle === iconStyles[i])) {
                activeFamilyAvailableStyles.push(iconStyles[i]);
            }
        }

        // set state, but if we only have one available style, just show the all button
        this.setState({
            activeFamilyAvailableStyles: (activeFamilyAvailableStyles.length == 1 ? [] : activeFamilyAvailableStyles),
        })

        // filter the style
        if (style && style !== 'all') {
            list = list.filter((icon) => {
                return (icon.iconStyle == style);
            });
        }

        return list;
    }

    /**
     * Search the icons for the desired icons
     * @param {string} value the value to filter the icons by
     */
    searchIcons(value) {
        let newList = this.state.filteredList;

        // if we have nothing filter the list to family and style
        if (value === "") {
            newList = this.filterByFamilyAndOrStyle();
        } else {
            newList = newList.filter((icon) => {
                return (icon.shortName.includes(value));
            });
        }

        //update the filtered list as we want to always have a reference to the full list
        this.setState({
            filteredList: newList,
            searchValue: value,
        });
    }

    /**
     * Get the icons via ajax
     */
    async getTheIcons() {
        const {iconAjax} = this.props.data;

        if (fullIconList.length == 0) {
            await fetch(iconAjax)
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`HTTP error: ${response.status}`);
                    }

                    return response.json();
                })
                .then(data => {
                    const fullIconListArray = (Array.isArray(data.icons) ? data.icons : Object.values(data.icons));

                    // update on the page
                    fullIconList = fullIconListArray;
                    iconAmount = data.iconAmount;
                    iconVersion = data.iconVersion;
                    iconFamilies = Object.values(data.families);
                    iconStyles = Object.values(data.styles);

                    this.setState({
                        filteredList: fullIconList,
                        loadingIcons: false,
                    });


                    // update active style/family based on selected icon
                    this.doUpdateActiveFamilyAndStyleFromIcon();
                })
                .catch(error => {
                    this.setState({
                        loadingIcons: false,
                    });
                });
        } else {
            // load from var
            this.setState({
                filteredList: fullIconList,
                loadingIcons: false,
            });

            // update active style/family based on selected icon
            this.doUpdateActiveFamilyAndStyleFromIcon();
        }
    }

    /**
     * Update the active family and style from the selected icon
     */
    doUpdateActiveFamilyAndStyleFromIcon() {
        const activeIcon = this.state.value;
        let activeFamily = '';
        let activeStyle = '';

        // determine the active family and style
        if (activeIcon) {
            iconFamilies.forEach(element => {
                if (activeIcon.includes(element)) {
                    activeFamily = element;
                }
            });

            iconStyles.forEach(element => {
                if (activeIcon.includes(element)) {
                    activeStyle = element;
                }
            });

            // update the active family/style
            if (activeFamily || activeStyle) {
                this.handleFilterFamilyAndOrStyleClick(activeFamily, activeStyle);
            }
        }
    }

    /**
     * Toggle the icon holder
    */
   toggleIconHolder() {
        // set the state
        this.setState({
            iconHolderDisplay: (this.state.iconHolderDisplay === "hide" ? "show" : "hide"),
        });

        // get the icons
        this.getTheIcons();
    }

    /**
     * Handle when the update tasl link is clicked
     */
    async handleClickUpdateTaskLink() {
        const {taskLink} = this.props.data;

        // load from var
        this.setState({
            loadingIcons: true,
        });

        await fetch(taskLink)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error: ${response.status}`);
                }
            })
            .then(data => {
                // get the icons
                this.getTheIcons();
            })
            .catch(error => {
                this.setState({
                    loadingIcons: false,
                });
            });
    }

    render() {
        const {
            value,
            filteredList,
            searchValue,
            iconHolderDisplay,
            recentList,
            recentListHolderToggle,
            loadingIcons,
            activeFilterStyle,
            activeFilterFamily,
            activeFamilyAvailableStyles
        } = this.state;
        const {FieldGroup} = this.props;
        const newProps = {
            ...this.props,
            className: classNames('fapicker-field')
          };

        let noIconWarning;
        if ((filteredList.length == 0 && (!iconVersion || !iconAmount) && !loadingIcons)) {
            noIconWarning = <p className='alert alert-warning'>
                <span>
                    {ss.i18n._t('FontAwesomeIconPicker.RUN_TASK_MESSAGE', '_Please run the following task to generate the data for the field:')}
                    <button class="btn-task-link btn action btn-outline-primary" onClick={() => this.handleClickUpdateTaskLink()} target="_blank">
                        <span aria-hidden="true" class="btn__icon font-icon-rocket"></span>
                        task
                    </button>
                </span>
            </p>;
        }

        return (
            <FieldGroup {...newProps}>
                <ReactTooltip />
                <div className={classNames(iconHolderDisplay == "hide" ? "" : "expand", "fapicker-icons", (loadingIcons ? "loading" : ''))}>
                    <div class="fapicker-icons__search-holder">
                        <span class="fapicker-icons__holder__icon">
                            <FAPickerRemove currentValue={value} onChange={this.handleChange} />
                            <i class={value} data-tip={value}></i>
                        </span>
                        <input type="text" value={searchValue} className={classNames(iconHolderDisplay, "text")} placeholder={ss.i18n._t('FontAwesomeIconPicker.FILTER_TEXT', '_Filter...')} onChange={(e) => this.searchIcons(e.target.value)}/>
                        <button className={classNames(iconHolderDisplay, "fapicker-icons__recent-icon-button")} data-tip={ss.i18n._t('FontAwesomeIconPicker.RECENTLY_USED_ICONS', '_Recently used icons')} onClick={() => this.handleClickRecentList()}>
                            <i class="fas fa-redo"></i>
                        </button>
                        <div
                            ref={this.recentListRef}
                            className={classNames(recentListHolderToggle == true ? "list-open" : "hide", iconHolderDisplay, "fapicker-icons__recent-icon-list")}
                        >
                            {recentList.map((icon) => {
                                return (<FAPickerIcon className={this.state.value == icon ? 'active' : null} fullIconName={icon} onChange={this.handleChange}/>);
                            })}
                        </div>
                    </div>

                    {/* Family toggles */}
                    {/* @todo span should be switched to button */}
                    {(<div className={classNames(iconHolderDisplay, 'family-select-holder')}>
                        <button
                            onClick={() => this.handleFilterFamilyAndOrStyleClick('all', 'all')}
                            className={classNames('family-select__button', (activeFilterFamily == 'all' ? 'active-family' : ''))}
                        >
                            {ss.i18n._t('FontAwesomeIconPicker.ALL', '_all')}
                        </button>

                        {iconFamilies.slice(0, 4).map((icon) => {
                            return(
                                <button
                                    key={icon}
                                    onClick={() => this.handleFilterFamilyAndOrStyleClick(icon, 'all')}
                                    data-tip={ss.i18n._t('FontAwesomeIconPicker.' + icon.toUpperCase(), '_' + icon)}
                                    className={'family-select__button ' + (activeFilterFamily == icon ? 'active-family' : '')}
                                >
                                    {ss.i18n._t('FontAwesomeIconPicker.' + icon.toUpperCase(), '_' + icon)}
                                </button>
                            );
                        })}

                        {iconFamilies.length > 4 && (
                            <>
                                <button
                                    className={classNames("family-select__button", (iconFamilies.slice(4).includes(activeFilterFamily) ? 'active-family' : ''))}
                                    data-tip={this.state.showOverflow ? ss.i18n._t('FontAwesomeIconPicker.SHOW_LESS', '_Show less') : ss.i18n._t('FontAwesomeIconPicker.SHOW_MORE', '_Show more')}
                                    onClick={() => this.setState({ showOverflow: !this.state.showOverflow })}
                                >
                                    {
                                        (() => {
                                            if (activeFilterFamily && iconFamilies.slice(4).includes(activeFilterFamily)) {
                                                return ss.i18n._t('FontAwesomeIconPicker.' + activeFilterFamily.toUpperCase(), '_' + activeFilterFamily);
                                            } else {
                                                return this.state.showOverflow ? ss.i18n._t('FontAwesomeIconPicker.SHOW_LESS', '_Show less') : ss.i18n._t('FontAwesomeIconPicker.SHOW_MORE', '_Show more')
                                            }
                                        })()
                                    }
                                    <span class="select__button--indicator">
                                        <i class="fa-solid fa-chevrons-right"></i>
                                    </span>
                                </button>

                                <div
                                    ref={this.familySelectRef}
                                    className={classNames('family-select-overflow', (this.state.showOverflow ? '' : 'hide'))}
                                >
                                    {iconFamilies.slice(4).map((icon) => {
                                        return (
                                            <button
                                                key={icon}
                                                onClick={() => this.handleFilterFamilyAndOrStyleClick(icon, 'all')}
                                                data-tip={ss.i18n._t('FontAwesomeIconPicker.' + icon.toUpperCase(), '_' + icon)}
                                                className={'family-select__button ' + (activeFilterFamily == icon ? 'active-family' : '')}
                                            >
                                                {ss.i18n._t('FontAwesomeIconPicker.' + icon.toUpperCase(), '_' + icon)}
                                            </button>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                    </div>)}

                    {/* Style toggles */}
                    <ul className={classNames(iconHolderDisplay, "fapicker-icons__type-selector")}>
                        <li
                            onClick={() => this.handleFilterFamilyAndOrStyleClick(null, 'all')}
                            className={classNames(activeFilterStyle == 'all' ? 'active' : '')}
                        >
                            {ss.i18n._t('FontAwesomeIconPicker.ALL', 'all')
                        }</li>
                        {iconStyles.map((icon, id) => {
                            return(
                                <li
                                    onClick={() => this.handleFilterFamilyAndOrStyleClick(null, icon)}
                                    className={ classNames((activeFilterStyle == icon ? 'active' : ''), (activeFamilyAvailableStyles.includes(icon) ? '' : 'hide')) }
                                >
                                    {ss.i18n._t('FontAwesomeIconPicker.' + icon.toUpperCase(), '_' + icon)}
                                </li>
                            );
                        })}
                    </ul>

                    {/* Holder for icons */}
                    <div className={classNames(iconHolderDisplay, "fapicker-icons__holder")}>
                        <div>
                            <PaginatedList
                                list={filteredList}
                                itemsPerPage={100}

                                renderList={(icons, key) => (
                                    icons.map((icon, id) => {
                                        const fullName = 'fa-' + icon.iconFamily + ' fa-' + icon.iconStyle + ' fa-' + icon.shortName;
                                        return (
                                            <div data-tip={fullName}>
                                                <FAPickerIcon className={(this.state.value == fullName ? 'active' : null)} iconValue={icon} onChange={this.handleChange} />
                                            </div>
                                        );
                                    })
                                )}
                            />
                        </div>
                        <div class="loader"><i class="fa-solid fa-spinner fa-spin"></i></div>
                    </div>

                    <div class="fapicker-icons__bottom">
                        <span className={classNames(iconHolderDisplay, "small version")}>{ss.i18n._t('FontAwesomeIconPicker.VERSION', '_Version')} <strong>{iconVersion}</strong></span>
                        <span className={classNames(iconHolderDisplay, "small icons")}><strong>{iconAmount}</strong> {ss.i18n._t('FontAwesomeIconPicker.ICONS', '_Icons')}</span>
                        <FAPickerExpand toggleIconHolder={this.toggleIconHolder} currentValue={iconHolderDisplay} />
                    </div>
                </div>
                { noIconWarning }
            </FieldGroup>
        )
    }
}

FAPickerField.defaultProps = {
    extraClass: '',
    value: ''
};

FAPickerField.propTypes = {
    extraClass: PropTypes.string,
    id: PropTypes.string,
    name: PropTypes.string.isRequired,
    children: PropTypes.array.isRequired,
    onAutofill: PropTypes.func,
    onChange: PropTypes.func,
    value: PropTypes.string,
    readOnly: PropTypes.bool
};

//export default FAPickerField;
export { FAPickerField as Component };

export default inject(
    ['FieldGroup']
  )(FAPickerField);
