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
            // search
            searchValue: null,
        };

        this.handleChange = this.handleChange.bind(this);
        this.handleFilterFamilyAndOrStyleClick = this.handleFilterFamilyAndOrStyleClick.bind(this);
        // handle search icons
        this.searchIcons = this.searchIcons.bind(this);
        // handle toggling icon holder
        this.toggleIconHolder = this.toggleIconHolder.bind(this);
        // handle clicking on recent icon list button
        this.handleClickRecentList = this.handleClickRecentList.bind(this);

        this.handleClickUpdateTaskLink = this.handleClickUpdateTaskLink.bind(this);
    }


    componentDidUpdate(prevProps, prevState) {
        if (prevState.filteredList !== this.state.filteredList) {
            ReactTooltip.rebuild();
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
     * Toggle the icon holder
    */
   toggleIconHolder() {
       const {iconAjax} = this.props.data;
       const activeIcon = this.state.value;
       let activeFamily = '';
       let activeStyle = '';

        // set the state
        this.setState({
            iconHolderDisplay: (this.state.iconHolderDisplay === "hide" ? "show" : "hide"),
        });

        if (fullIconList.length == 0) {
            // @todo should only happen once per component - maybe even have it stored as a var and check to see if it's set before doing this?
            fetch(iconAjax)
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`HTTP error: ${response.status}`);
                    }

                    return response.json();
                })
                .then(data => {
                    const fullIconListArray = Array.isArray(data.icons) ? data.icons : Object.values(data.icons);

                    // update on the page
                    fullIconList = fullIconListArray;
                    iconAmount = data.iconAmount;
                    iconVersion = data.iconVersion;
                    iconFamilies = Object.values(data.families);
                    iconStyles = Object.values(data.styles);

                    // @todo this should move filtered list to a handle
                    this.setState({
                        filteredList: fullIconList,
                        loadingIcons: false,
                    });


                    // determine the active family
                    // @todo reduce duplicate code rewrtie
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
                    }

                    // if we have an active family already atempt to switch tabs
                    if (activeFamily) {
                        this.handleFilterFamilyAndOrStyleClick(activeFamily, activeStyle);
                    }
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

            // determine the active family
            // @todo reduce duplicate code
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
            }

            // if we have an active family already atempt to switch tabs
            if (activeFamily) {
                this.handleFilterFamilyAndOrStyleClick(activeFamily, activeStyle);
            }
        }
    }

    handleClickUpdateTaskLink() {
        const {taskLink} = this.props.data;
        console.log('test');

        // load from var
        this.setState({
            loadingIcons: true,
        });

        // @todo the task needs to be converted to return json if the request is json
        fetch(taskLink)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error: ${response.status}`);
                }
            })
            .then(data => {
                console.log('done loading task');
                // @todo should refresh the icons
                this.setState({
                    loadingIcons: false,
                });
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
            activeFilterFamily
        } = this.state;
        const {taskLink} = this.props.data;
        const {FieldGroup} = this.props;
        const newProps = {
            ...this.props,
            className: classNames('fapicker-field')
          };

        let noIconWarning;
        if ((filteredList.length == 0 && (!iconVersion || !iconAmount) && iconHolderDisplay == 'show') || (filteredList.length == 0 && (iconVersion || iconAmount) && iconHolderDisplay == 'show')) {
            noIconWarning = <p className='alert alert-warning'>
                {/* @todo button should be disabled if it is loading */}
                <span>Please run the following <button onClick={() => this.handleClickUpdateTaskLink()} target="_blank">task</button> to generate the data for the field.</span>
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
                        <span className={classNames(iconHolderDisplay, "fapicker-icons__recent-icon-button")} data-tip={ss.i18n._t('FontAwesomeIconPicker.RECENTLY_USED_ICONS', '_Recently used icons')} onClick={() => this.handleClickRecentList()}><i class="fas fa-redo"></i></span>
                        <div className={classNames(recentListHolderToggle == true ? "list-open" : "hide", iconHolderDisplay, "fapicker-icons__recent-icon-list")}>
                            {recentList.map((icon) =>
                                <FAPickerIcon className={this.state.value == icon ? 'active' : null} fullIconName={icon} onChange={this.handleChange}/>
                            )}
                        </div>
                    </div>

                    {/* Family toggles */}
                    {(<div className={classNames(iconHolderDisplay, 'family-select-holder')}>
                        <span onClick={() => this.handleFilterFamilyAndOrStyleClick('all')} className={'family-select__button ' + (activeFilterFamily == 'all' ? 'active-family' : '')}>{ss.i18n._t('FontAwesomeIconPicker.ALL', '_all')}</span>
                        {iconFamilies.map((icon, id) => {
                            return(<span onClick={() => this.handleFilterFamilyAndOrStyleClick(icon)} className={'family-select__button ' + (activeFilterFamily == icon ? 'active-family' : '')}>{ss.i18n._t('FontAwesomeIconPicker.' + icon.toUpperCase(), '_' + icon)}</span>);
                        })}
                    </div>)}

                    {/* Style toggles */}
                    <ul className={classNames(iconHolderDisplay, "fapicker-icons__type-selector")}>
                        <li onClick={() => this.handleFilterFamilyAndOrStyleClick(null, 'all')} class={(activeFilterStyle == 'all' ? 'active' : '')}>{ss.i18n._t('FontAwesomeIconPicker.ALL', 'all')}</li>
                        {iconStyles.map((icon, id) => {
                            // @todo translations
                            return(<li onClick={() => this.handleFilterFamilyAndOrStyleClick(null, icon)} class={(activeFilterStyle == icon ? 'active' : '')}>{ss.i18n._t('FontAwesomeIconPicker.' + icon.toUpperCase(), '_' + icon)}</li>);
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
