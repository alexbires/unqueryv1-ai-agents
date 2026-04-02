/**
 * Example jQuery code to be converted
 */

// Document ready
$(document).ready(function() {
  console.log('App initialized');
  
  // Initialize components
  initializeNavigation();
  initializeForm();
  initializeDataTable();
});

/**
 * Setup navigation interactions
 */
function initializeNavigation() {
  // Mobile menu toggle
  $('.menu-toggle').click(function() {
    $('.mobile-menu').slideToggle(300);
    $(this).toggleClass('active');
  });
  
  // Dropdown menus
  $('.nav-item.has-dropdown').hover(
    function() {
      $(this).find('.dropdown').fadeIn(200);
    },
    function() {
      $(this).find('.dropdown').fadeOut(200);
    }
  );
  
  // Smooth scroll to anchors
  $('a[href^="#"]').on('click', function(e) {
    e.preventDefault();
    var target = $(this).attr('href');
    $('html, body').animate({
      scrollTop: $(target).offset().top - 80
    }, 500);
  });
}

/**
 * Setup form validation and submission
 */
function initializeForm() {
  var form = $('#contact-form');
  
  // Real-time validation
  form.find('input, textarea').on('blur', function() {
    validateField($(this));
  });
  
  // Form submission
  form.on('submit', function(e) {
    e.preventDefault();
    
    // Validate all fields
    var isValid = true;
    form.find('input, textarea').each(function() {
      if (!validateField($(this))) {
        isValid = false;
      }
    });
    
    if (!isValid) {
      return;
    }
    
    // Submit form via AJAX
    var formData = {
      name: $('#name').val(),
      email: $('#email').val(),
      message: $('#message').val()
    };
    
    $.ajax({
      url: '/api/contact',
      method: 'POST',
      data: JSON.stringify(formData),
      contentType: 'application/json',
      success: function(response) {
        showNotification('Message sent successfully!', 'success');
        form[0].reset();
      },
      error: function(xhr, status, error) {
        showNotification('Failed to send message. Please try again.', 'error');
      }
    });
  });
}

/**
 * Validate a form field
 */
function validateField($field) {
  var value = $field.val().trim();
  var type = $field.attr('type');
  var isValid = true;
  var errorMessage = '';
  
  // Required check
  if ($field.prop('required') && !value) {
    isValid = false;
    errorMessage = 'This field is required';
  }
  
  // Email validation
  if (type === 'email' && value) {
    var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(value)) {
      isValid = false;
      errorMessage = 'Please enter a valid email';
    }
  }
  
  // Update UI
  var $group = $field.closest('.form-group');
  if (isValid) {
    $group.removeClass('error').find('.error-message').remove();
  } else {
    $group.addClass('error');
    if (!$group.find('.error-message').length) {
      $group.append('<span class="error-message">' + errorMessage + '</span>');
    }
  }
  
  return isValid;
}

/**
 * Setup data table with sorting and filtering
 */
function initializeDataTable() {
  var table = $('#data-table');
  var rows = table.find('tbody tr');
  
  // Column sorting
  table.find('th[data-sortable]').on('click', function() {
    var column = $(this).data('column');
    var currentOrder = $(this).data('order') || 'asc';
    var newOrder = currentOrder === 'asc' ? 'desc' : 'asc';
    
    // Update header
    table.find('th').removeClass('sorted-asc sorted-desc');
    $(this).addClass('sorted-' + newOrder).data('order', newOrder);
    
    // Sort rows
    var sortedRows = rows.sort(function(a, b) {
      var aVal = $(a).find('td').eq(column).text();
      var bVal = $(b).find('td').eq(column).text();
      
      if (newOrder === 'asc') {
        return aVal.localeCompare(bVal);
      } else {
        return bVal.localeCompare(aVal);
      }
    });
    
    table.find('tbody').html(sortedRows);
  });
  
  // Search/filter
  $('#table-search').on('keyup', function() {
    var searchTerm = $(this).val().toLowerCase();
    
    rows.each(function() {
      var rowText = $(this).text().toLowerCase();
      $(this).toggle(rowText.indexOf(searchTerm) > -1);
    });
    
    updateTableInfo();
  });
  
  // Row selection
  table.on('click', 'tbody tr', function() {
    $(this).toggleClass('selected');
    updateSelectedCount();
  });
  
  // Pagination
  var itemsPerPage = 10;
  var currentPage = 1;
  var totalPages = Math.ceil(rows.length / itemsPerPage);
  
  function showPage(page) {
    rows.hide();
    rows.slice((page - 1) * itemsPerPage, page * itemsPerPage).show();
    currentPage = page;
    updatePagination();
  }
  
  function updatePagination() {
    var $pagination = $('.pagination');
    $pagination.empty();
    
    for (var i = 1; i <= totalPages; i++) {
      var $btn = $('<button>')
        .text(i)
        .toggleClass('active', i === currentPage)
        .on('click', (function(pageNum) {
          return function() {
            showPage(pageNum);
          };
        })(i));
      
      $pagination.append($btn);
    }
  }
  
  showPage(1);
}

/**
 * Show notification message
 */
function showNotification(message, type) {
  var $notification = $('<div>')
    .addClass('notification')
    .addClass('notification-' + type)
    .text(message);
  
  $('body').append($notification);
  
  setTimeout(function() {
    $notification.addClass('show');
  }, 10);
  
  setTimeout(function() {
    $notification.removeClass('show');
    setTimeout(function() {
      $notification.remove();
    }, 300);
  }, 3000);
}

/**
 * Update table info
 */
function updateTableInfo() {
  var visible = $('#data-table tbody tr:visible').length;
  var total = $('#data-table tbody tr').length;
  $('#table-info').text('Showing ' + visible + ' of ' + total + ' entries');
}

/**
 * Update selected count
 */
function updateSelectedCount() {
  var count = $('#data-table tbody tr.selected').length;
  $('#selected-count').text(count + ' selected');
}

// Utility functions using jQuery
var utils = {
  // Debounce function
  debounce: function(func, wait) {
    var timeout;
    return function() {
      var context = this;
      var args = arguments;
      clearTimeout(timeout);
      timeout = setTimeout(function() {
        func.apply(context, args);
      }, wait);
    };
  },
  
  // Get form data as object
  getFormData: function($form) {
    var data = {};
    $form.find('input, textarea, select').each(function() {
      var $field = $(this);
      data[$field.attr('name')] = $field.val();
    });
    return data;
  },
  
  // Scroll to element
  scrollTo: function(selector, offset) {
    offset = offset || 0;
    var $target = $(selector);
    if ($target.length) {
      $('html, body').animate({
        scrollTop: $target.offset().top - offset
      }, 500);
    }
  }
};
